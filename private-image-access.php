<?php
declare(strict_types=1);
require_once __DIR__ . '/companion-chat-helper.php';

function imv_private_image_allowed(PDO $db, array $metadata, string $name, string $viewer, bool $admin): bool {
    if (($metadata['kind'] ?? '') === 'scan') return $admin;
    if (($metadata['kind'] ?? '') === 'barrier') return false;
    if (in_array($metadata['kind'] ?? '', ['chat', 'correction'], true) && ($metadata['owner'] ?? '') !== '') {
        $q=$db->prepare('SELECT 1 FROM users WHERE id=?');
        $q->execute([$metadata['owner']]);
        if (!$q->fetchColumn()) return false;
    }
    if ($admin) return true;
    if ($viewer === '') return false;
    if (($metadata['owner'] ?? '') === $viewer) return true;
    if (($metadata['kind'] ?? '') === 'admin-chat') {
        $url='/private-image.php?file='.rawurlencode($name);
        $legacy = '/uploads/admin-chat/' . substr($name, 6);
        $q=$db->prepare('SELECT 1 FROM admin_chat_deliveries d JOIN admin_chat_messages m ON m.id=d.message_id WHERE d.user_id=? AND m.image_url IN (?,?) LIMIT 1');
        $q->execute([$viewer,$url,$legacy]);return (bool)$q->fetchColumn();
    }
    if (($metadata['kind'] ?? '') !== 'chat') return false;
    $url = '/private-image.php?file=' . rawurlencode($name);
    $old = '/uploads/chat/' . $name;
    $query=$db->prepare("SELECT DISTINCT request_id FROM chat_messages WHERE JSON_UNQUOTE(JSON_EXTRACT(payload,'$.image_url')) IN (?,?,?,?)");
    $query->execute([$url,'https://inclusivemap.app'.$url,$old,'https://inclusivemap.app'.$old]);
    $chatIds=$query->fetchAll(PDO::FETCH_COLUMN);
    foreach($chatIds as $chatId){
        if(strpos($chatId,'dm:')===0){
            $q=$db->prepare("SELECT user_a,user_b FROM community_profile_friends WHERE (user_a=? OR user_b=?) AND status='accepted' AND blocked_a=0 AND blocked_b=0");$q->execute([$viewer,$viewer]);
            foreach($q->fetchAll(PDO::FETCH_ASSOC)as $pair)if(companion_chat_pair_id($pair['user_a'],$pair['user_b'])===$chatId)return true;
            continue;
        }
        $group=strpos($chatId,'group:')===0;$id=$group?substr($chatId,6):$chatId;
        $q=$db->prepare('SELECT payload FROM volunteer_requests WHERE id=?');$q->execute([$id]);$value=$q->fetchColumn();if(!$value)continue;
        $mission=json_decode($value,true);if(!is_array($mission)||!in_array($mission['status']??'',['accepted','confirmed','completed'],true))continue;
        if($group){$members=companion_outing_chat_group($mission);if(in_array($viewer,$members['participant_ids']??[],true))return true;}
        elseif(in_array($viewer,[(string)($mission['requester_id']??''),(string)($mission['volunteer_id']??'')],true))return true;
    }
    return false;
}
