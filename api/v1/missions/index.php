<?php
declare(strict_types=1);
require dirname(__DIR__) . '/_bootstrap.php';
require_once dirname(__DIR__, 3) . '/mission-expiry.php';
api_require_method('GET');

$u = api_require_user();
imv_archive_unassigned_missions(MapsDatabaseConnection::get());
$all = api_read_json('volunteer_requests.json');
$status = trim((string)($_GET['status'] ?? ''));
$limit = max(1, min(100, (int)($_GET['limit'] ?? 50)));
$offset = max(0, (int)($_GET['cursor'] ?? 0));
$waiting = [];
if ($u['role'] === 'volunteer') {
    $waiting = array_fill_keys(MapsDatabaseConnection::get()->query(
        "SELECT DISTINCT og.request_id
         FROM outing_guides og
         JOIN outing_members om ON om.plan_id=og.plan_id AND om.status='pending'"
    )->fetchAll(PDO::FETCH_COLUMN), true);
}
$visible = array_values(array_filter($all, static function ($mission) use ($u, $status, $waiting) {
    $missionStatus = (string)($mission['status'] ?? '');
    if ($missionStatus === IMV_MISSION_EXPIRED) {
        return ($status === '' || $status === 'completed')
            && ($u['role'] === 'admin' || (string)($mission['requester_id'] ?? '') === $u['id']);
    }
    if ($status !== '' && $missionStatus !== $status) return false;
    if ($u['role'] === 'admin') return true;
    if ($u['role'] === 'requester') return (string)($mission['requester_id'] ?? '') === $u['id'];
    if ((string)($mission['volunteer_id'] ?? '') === $u['id']) return true;
    return in_array($missionStatus, ['pending', 'offered'], true)
        && !($missionStatus === 'pending' && isset($waiting[(string)($mission['id'] ?? '')]));
}));
usort($visible,static fn($a,$b)=>((int)($b["timestamp"]??0)<=>(int)($a["timestamp"]??0))?:strcmp((string)($b["id"]??""),(string)($a["id"]??""))); $slice=array_slice($visible,$offset,$limit); $items=array_map(function($m)use($u){$own=(string)($m["requester_id"]??"")===$u["id"];$accepted=(string)($m["volunteer_id"]??"")===$u["id"]&&in_array((string)($m["status"]??""),["accepted","confirmed","in_progress","completed"],true);$private=$u["role"]==="admin"||$own||$accepted;$sharesPhone=$u["role"]==="admin"||$own||($accepted&&($m["contact_method"]??"call")!=="chat");$name=trim((string)($m["user_name"]??"მომხმარებელი"));$first=preg_split("/\s+/u",$name)[0]??"მომხმარებელი";return["id"=>(string)($m["id"]??""),"request_code"=>(string)($m["request_code"]??""),"is_outing"=>!empty($m["outing_id"]),"is_tour"=>count(array_filter((array)($m["outing_stops"]??[]),static fn($stop)=>is_array($stop)&&!empty($stop["tourism_id"])))>0,"requester_id"=>$private?(string)($m["requester_id"]??""):null,"requester_display_name"=>$private?$name:$first,"requester_phone"=>$sharesPhone?(string)($m["user_phone"]??""):null,"place_id"=>(string)($m["place_id"]??""),"place_title"=>(string)($m["place_title"]??""),"assistance_type"=>(string)($m["assistance_type"]??"social"),"scheduled_at"=>$private?(string)($m["date_time"]??""):substr((string)($m["date_time"]??""),0,10),"meeting_point"=>$private?(string)($m["meeting_point"]??""):"","meeting_location"=>["lat"=>$private?(float)($m["start_lat"]??0):0,"lng"=>$private?(float)($m["start_lng"]??0):0],"destination"=>["lat"=>($private||empty($m["outing_id"]))?(float)($m["lat"]??0):0,"lng"=>($private||empty($m["outing_id"]))?(float)($m["lng"]??0):0],"comment"=>$private?(string)($m["comment"]??""):"","status"=>($m["status"]??"")===IMV_MISSION_EXPIRED?"completed":(string)($m["status"]??"pending"),"completion_reason"=>($m["status"]??"")===IMV_MISSION_EXPIRED?"no_volunteer":null,"created_at"=>(string)($m["timestamp"]??"")];},$slice);$next=$offset+count($slice)<count($visible)?(string)($offset+count($slice)):null;api_response(["ok"=>true,"items"=>$items,"next_cursor"=>$next,"total"=>count($visible),"server_time"=>gmdate(DATE_ATOM)]);
