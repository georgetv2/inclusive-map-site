<?php
function companion_chat_pair_id($a, $b) {
    $pair = [(string)$a,(string)$b]; sort($pair, SORT_STRING);
    // chat_messages.request_id is VARCHAR(64); keep the pair key within it.
    return 'dm:' . substr(hash('sha256', json_encode($pair)), 0, 60);
}
function companion_friend_request($target, $viewer) {
    if (!$target || $target === $viewer || strlen($target)>128) return null;
    try {
        $pair=[$target,$viewer]; sort($pair,SORT_STRING);
        $q=maps_db()->prepare("SELECT status FROM community_profile_friends WHERE user_a=? AND user_b=? AND status='accepted' AND blocked_a=0 AND blocked_b=0");
        $q->execute($pair); if (!$q->fetchColumn()) return null;
        return ['id'=>'friend:'.$target,'requester_id'=>$viewer,'volunteer_id'=>$target,'status'=>'accepted'];
    } catch (PDOException $e) { return null; }
}
// Each confirmed outing group has its own thread, separate from private messages.
function companion_outing_chat_group(array $request, bool $requireStarted=true): array {
    $started = !empty($request['outing_group_chat_started']);
    if ($requireStarted && !$started) return [];
    if (empty($request['outing_id']) || empty($request['volunteer_id']) || !in_array($request['status'] ?? '', ['accepted','completed'], true)) return [];
    $db = maps_db();
    $threadId = 'group:' . $request['id'];
    $q=$db->prepare("SELECT user_id,status,UNIX_TIMESTAMP(updated_at) AS status_time FROM outing_members WHERE plan_id=? AND status<>'withdrawn'");
    $q->execute([$request['outing_id']]);$members=$q->fetchAll(PDO::FETCH_ASSOC);
    if (!$members && !$started) return [];
    $originalIds = $request['outing_group_chat_member_ids'] ?? null;
    $legacyStart = 0;
    if ($started && !is_array($originalIds)) {
        // For pre-existing chats, use the original system event as evidence of when access began.
        $q = $db->prepare("SELECT MIN(sent_at) FROM chat_messages WHERE request_id=?
            AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.kind'))='companion_event'
            AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.event_type'))='accepted'");
        $q->execute([$threadId]);
        $legacyStart = (int)$q->fetchColumn();
    }
    $ids=[(string)$request['requester_id'],(string)$request['volunteer_id']];
    foreach ($members as $member) {
        if ($member['status'] !== 'accepted') continue;
        $id = (string)$member['user_id'];
        if (!$started || (is_array($originalIds) ? in_array($id, $originalIds, true) : (int)$member['status_time'] < $legacyStart)) {
            $ids[] = $id;
        }
    }
    $ids=array_values(array_unique($ids));$names=[];
    $q=maps_db()->prepare('SELECT id,payload FROM users WHERE id IN ('.implode(',',array_fill(0,count($ids),'?')).')');$q->execute($ids);
    foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $person) {$p=json_decode($person['payload'],true)?:[];$names[(string)$person['id']]=$p['full_name']??$p['username']??'მონაწილე';}
    return ['id'=>$threadId,'request_id'=>$request['id'],'volunteer_id'=>(string)$request['volunteer_id'],'participant_ids'=>$ids,'participant_names'=>array_map(static function($id)use($names){return $names[$id]??'მონაწილე';},$ids)];
}
// A private conversation includes only requests assigned to the same two participants.
function companion_chat_request_ids(array $requests, $requestId) {
    if (strpos((string)$requestId,'group:')===0) return [(string)$requestId];
    $selected = null;
    foreach ($requests as $request) if ((string)$request['id'] === (string)$requestId) { $selected = $request; break; }
    if (!$selected || empty($selected['requester_id']) || empty($selected['volunteer_id'])) return [(string)$requestId];
    $pairId = companion_chat_pair_id($selected['requester_id'], $selected['volunteer_id']);
    $ids = [];
    if (strpos((string)$requestId, 'friend:') === 0 || companion_friend_request((string)$selected['volunteer_id'], (string)$selected['requester_id'])) {
        $ids[] = $pairId;
    }
    foreach ($requests as $request) {
        if (!empty($request['volunteer_id']) && companion_chat_pair_id($request['requester_id'],$request['volunteer_id']) ===
            companion_chat_pair_id($selected['requester_id'],$selected['volunteer_id'])) $ids[] = (string)$request['id'];
    }
    return $ids;
}
function companion_chat_event(array $request, $type, $actor) {
    $message = [
        'id'=>uniqid(), 'request_id'=>$request['id'], 'sender_id'=>(string)$actor,
        'sender_name'=>'', 'timestamp'=>time(), 'image_url'=>'', 'kind'=>'companion_event',
        'event_type'=>$type, 'event_volunteer_id'=>$request['volunteer_id'] ?? '',
        'message'=>$type === 'offered' ? 'მეგზურმა დახმარება შემოგთავაზათ' : 'მეგზურის დახმარება დადასტურდა',
        'place_title'=>$request['place_title'] ?? '', 'date_time'=>$request['date_time'] ?? '',
        'meeting_point'=>$request['meeting_point'] ?? '',
        'request_code'=>$request['request_code']??'', 'mission_id'=>$request['mission_id']??$request['id'], 'mission_url'=>'/?mission='.rawurlencode($request['mission_id']??$request['id'])
    ];
    $db=maps_db();$lock='ih_chat_event_'.substr(hash('sha256',($request['id']??'').':'.$type.':'.($request['volunteer_id']??'')),0,40);$locked=false;
    try {
        $q=$db->prepare('SELECT GET_LOCK(?,10)');$q->execute([$lock]);$locked=(bool)$q->fetchColumn();
        if(!$locked)throw new RuntimeException('Chat event store is busy');
        // Retrying the same transition must not duplicate the timeline event.
        $q=$db->prepare("SELECT 1 FROM chat_messages WHERE request_id=? AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.event_type'))=? AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.event_volunteer_id')),'')=? LIMIT 1");
        $q->execute([$message['request_id'],$type,$message['event_volunteer_id']]);
        if($q->fetchColumn())return;
        $q=$db->prepare('INSERT INTO chat_messages(id,payload,request_id,sender_id,sent_at) VALUES(?,?,?,?,?)');
        $q->execute([$message['id'],json_encode($message,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$message['request_id'],$message['sender_id'],$message['timestamp']]);
    }catch(Throwable $e){error_log('Companion chat event could not be saved: '.$e->getMessage());}
    finally{if($locked){$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute([$lock]);}}
}
