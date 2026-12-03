<?php
require_once __DIR__.'/request-code-helper.php';
require_once __DIR__.'/mission-display-title.php';
// Outing logistics and invitations are separate from the original saved plans.
function outing_group_schema(PDO $db): void {
    // Keep issued tour numbers even when a plan is deleted; AUTO_INCREMENT allocates atomically.
    $db->exec("CREATE TABLE IF NOT EXISTS outing_codes(code BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,plan_id VARCHAR(32) NOT NULL UNIQUE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $db->exec("CREATE TABLE IF NOT EXISTS outing_logistics(plan_id VARCHAR(32) PRIMARY KEY,payload TEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $db->exec("CREATE TABLE IF NOT EXISTS outing_members(plan_id VARCHAR(32) NOT NULL,user_id VARCHAR(128) NOT NULL,status VARCHAR(20) NOT NULL DEFAULT 'pending',updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,PRIMARY KEY(plan_id,user_id),INDEX idx_user_status(user_id,status)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $db->exec("CREATE TABLE IF NOT EXISTS outing_guides(plan_id VARCHAR(32) PRIMARY KEY,request_id VARCHAR(128) NOT NULL,plan_hash VARCHAR(64) NOT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}
function outing_waiting_for_members(PDO $db,string $id): bool {$q=$db->prepare("SELECT 1 FROM outing_members WHERE plan_id=? AND status='pending' LIMIT 1");$q->execute([$id]);return (bool)$q->fetchColumn();}
function outing_person(PDO $db, string $id): array { $q=$db->prepare('SELECT payload FROM users WHERE id=?');$q->execute([$id]);return json_decode((string)$q->fetchColumn(),true)?:[]; }
function outing_logistics(PDO $db,string $id): array { $q=$db->prepare('SELECT payload FROM outing_logistics WHERE plan_id=?');$q->execute([$id]);return json_decode((string)$q->fetchColumn(),true)?:[]; }
function outing_member(PDO $db,string $id,string $user): string { if($user==='')return ''; $q=$db->prepare('SELECT status FROM outing_members WHERE plan_id=? AND user_id=?');$q->execute([$id,$user]);return (string)$q->fetchColumn(); }
function outing_blocked(PDO $db,string $a,string $b): bool {$q=$db->prepare('SELECT 1 FROM community_profile_friends WHERE ((user_a=? AND user_b=?) OR (user_a=? AND user_b=?)) AND (blocked_a=1 OR blocked_b=1)');$q->execute([$a,$b,$b,$a]);return (bool)$q->fetchColumn();}
function outing_guide(PDO $db,string $id): array { $q=$db->prepare('SELECT g.request_id,g.plan_hash,r.payload FROM outing_guides g LEFT JOIN volunteer_requests r ON r.id=g.request_id COLLATE utf8mb4_unicode_ci WHERE g.plan_id=?');$q->execute([$id]);$row=$q->fetch();if(!$row)return []; $r=json_decode($row['payload']??'',true)?:[];return ['id'=>$row['request_id'],'timestamp'=>(int)($r['timestamp']??0),'group_chat_started'=>!empty($r['outing_group_chat_started']),'request_code'=>$r['request_code']??'','display_title'=>$r?imv_mission_display_title($r,(string)($r['place_title']??'')):'','status'=>$r['status']??'cancelled','volunteer_name'=>$r['volunteer_name']??'','volunteer_id'=>$r['volunteer_id']??'','plan_hash'=>$row['plan_hash']]; }
function outing_group_read(PDO $db,array $row,string $user,bool $admin,bool $public=false): array {
    $row['stops']=json_decode($row['stops_json'],true)?:[];$row['needs']=json_decode($row['needs_json'],true)?:[];
    foreach($row['stops'] as &$stop)$stop['minutes']=(int)($stop['minutes']??30);unset($stop);
    $row['details']=array_replace(['start_time'=>'','meeting_point'=>'','meeting_lat'=>null,'meeting_lng'=>null,'guide_scope'=>'none','guide_stop_id'=>0,'guide_minutes'=>120,'guide_note'=>''],outing_logistics($db,$row['id']));
    $row['is_template']=(bool)$row['is_template'];$row['published']=(bool)$row['published'];$row['can_edit']=!$public&&($admin||($user!==''&&$row['owner_id']===$user&&!$row['is_template']));
    if(!empty($row['details']['tourism'])){
        $q=$db->prepare('SELECT code FROM outing_codes WHERE plan_id=?');$q->execute([$row['id']]);$code=$q->fetchColumn();
        if(!$code){$q=$db->prepare('INSERT IGNORE INTO outing_codes(plan_id) VALUES(?)');$q->execute([$row['id']]);$q=$db->prepare('SELECT code FROM outing_codes WHERE plan_id=?');$q->execute([$row['id']]);$code=$q->fetchColumn();}
        $row['tour_code']='IMT'.str_pad((string)$code,6,'0',STR_PAD_LEFT);
    }
    $owner=outing_person($db,$row['owner_id']);$row['organizer_name']=$owner['full_name']??$owner['username']??'Inclusive Map';
    $row['my_status']=$public?'':outing_member($db,$row['id'],$user);
    if (!$public) $row['organizer_avatar'] = $owner['avatar'] ?? '';
    $row['members']=[];
    if(!$public){$q=$db->prepare("SELECT m.user_id,m.status,u.payload FROM outing_members m JOIN users u ON u.id=m.user_id COLLATE utf8mb4_unicode_ci WHERE m.plan_id=? AND m.status<>'withdrawn' ORDER BY m.updated_at");$q->execute([$row['id']]);foreach($q->fetchAll() as $m){$p=json_decode($m['payload'],true)?:[];$row['members'][]=['id'=>$m['user_id'],'name'=>$p['full_name']??$p['username']??'მომხმარებელი','status'=>$m['status']];}$guide=outing_guide($db,$row['id']);unset($guide['volunteer_id'],$guide['plan_hash']);$guide['waiting_for_members']=($guide['status']??'')==='pending'&&outing_waiting_for_members($db,$row['id']);$row['guide']=$guide;}
    unset($row['owner_id'],$row['stops_json'],$row['needs_json']);
    if ($public || !$row['can_edit']) unset($row['share_token'],$row['details']['phone'],$row['details']['name']);
    if ($public) $row['details']['guide_note']='';
    if ($public && !$row['is_template']) {
        $row['notes'] = $row['visit_date'] = '';
        $row['needs'] = [];
        $row['organizer_name'] = 'Inclusive Map';
        $row['details'] = [];
        $row['stops'] = array_map(static function (array $stop): array {
            return ['place_id'=>(int)$stop['place_id'], 'minutes'=>(int)$stop['minutes']];
        }, $row['stops']);
    }
    return $row;
}
function outing_invitable(PDO $db,string $actor,string $target,bool $admin): bool {
    if($target===$actor||$target==='')return false;$person=outing_person($db,$target);if(!$person||($person['role']??'')!=='requester')return false;
    $q=$db->prepare('SELECT * FROM community_profile_friends WHERE (user_a=? AND user_b=?) OR (user_a=? AND user_b=?)');$q->execute([$actor,$target,$target,$actor]);$r=$q->fetch();
    if($r&&($r['blocked_a']||$r['blocked_b']))return false;
    return true;
}
function outing_detail_values(array $input): array {
    $d=$input['details']??[];$time=outing_text($d['start_time']??'');
    if($time!==''&&!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/',$time))outing_reply(['ok'=>false,'error'=>'გასვლის დაწყების დრო არასწორია.'],422);
    $scope=$d['guide_scope']??'none';if(!in_array($scope,['none','whole','stop'],true))outing_reply(['ok'=>false,'error'=>'აირჩიე მეგზურის დახმარების ტიპი.'],422);
    $minutes=outing_integer($d['guide_minutes']??120);if($minutes===null||$minutes<10||$minutes>1440)outing_reply(['ok'=>false,'error'=>'მეგზურის დრო არასწორია.'],422);
    $guideStopId=outing_integer($d['guide_stop_id']??0);
    if($guideStopId===null||$guideStopId<0)outing_reply(['ok'=>false,'error'=>'მეგზურის გაჩერება არასწორია.'],422);
    $lat=$d['meeting_lat']??null;$lng=$d['meeting_lng']??null;
    if($lat!==null||$lng!==null){if(!is_numeric($lat)||!is_numeric($lng)||!is_finite((float)$lat)||!is_finite((float)$lng)||abs((float)$lat)>90||abs((float)$lng)>180)outing_reply(['ok'=>false,'error'=>'შეხვედრის ლოკაცია არასწორია.'],422);$lat=(float)$lat;$lng=(float)$lng;}
    $extra=[];
    if (isset($d['tourism'])) {
        $tour=is_array($d['tourism'])?$d['tourism']:[];
        $allowed=['mode'=>['wheelchair','walking'],'limit'=>[3,6,10,15],'budget'=>array_merge([60,120,180,240,360,480,720],range(1440,14400,1440)),'preference'=>['shortest','gentle'],'theme'=>['all','culture','nature','family','quiet']];
        foreach($allowed as $key=>$values)if(!in_array($tour[$key]??null,$values,true))outing_reply(['ok'=>false,'error'=>'ტურის პარამეტრები არასწორია.'],422);
        require_once __DIR__.'/tourism-support.php';
        $catalogue=imv_tourism_catalogue()['places'];$mainLinks=imv_tourism_main_links();$known=[];$tourismPlaceIds=[];
        foreach($catalogue as $p){$ids=[imv_tourism_outing_id($p['id'])];if(isset($mainLinks[$p['id']]))$ids[]=(int)$mainLinks[$p['id']]['id'];$tourismPlaceIds[$p['id']]=$ids;foreach($ids as $tourId)$known[(string)$tourId]=true;}
        foreach($input['stops']??[] as $stop)if(!isset($known[(string)($stop['place_id']??'')]))outing_reply(['ok'=>false,'error'=>'ტურში აირჩიე ტურისტული ადგილები.'],422);
        $extra['tourism']=array_intersect_key($tour,$allowed);
        if(isset($tour['parentTourId'])){
            if(!is_string($tour['parentTourId'])||!preg_match('/^[a-f0-9]{32}$/',$tour['parentTourId']))outing_reply(['ok'=>false,'error'=>'მშობელი ტურის კოდი არასწორია.'],422);
            $extra['tourism']['parentTourId']=$tour['parentTourId'];
        }
        $tourPlaces=[];$cityNames=[];$selectedIds=[];
        foreach($catalogue as $p){$tourPlaces[$p['id']]=$p;if(!empty($p['city']))$cityNames[$p['city']]=true;}
        foreach($input['stops']??[] as $stop)$selectedIds[(string)($stop['place_id']??'')]=true;
        $isSelectedTourismPlace=static function($tourismId)use($selectedIds,$tourismPlaceIds):bool{foreach($tourismPlaceIds[$tourismId]??[] as $tourId)if(isset($selectedIds[(string)$tourId]))return true;return false;};
        if(isset($tour['regions'])){
            $regionData=imv_tourism_meta('regions');$regionNames=[];
            foreach($catalogue as $p){$r=($p['region']??'')?:($regionData['cityRegions'][$p['city']??'']??'');if($r!=='')$regionNames[$r]=true;}
            if(!is_array($tour['regions'])||count($tour['regions'])>6||count(array_unique($tour['regions'],SORT_REGULAR))!==count($tour['regions']))outing_reply(['ok'=>false,'error'=>'რეგიონების რიგი არასწორია.'],422);
            foreach($tour['regions'] as $r)if(!is_string($r)||!isset($regionNames[$r]))outing_reply(['ok'=>false,'error'=>'რეგიონი მიუწვდომელია.'],422);
            $extra['tourism']['regions']=array_values($tour['regions']);
        }
        if(isset($tour['cities'])){
            if(!is_array($tour['cities'])||count($tour['cities'])>6||count(array_unique($tour['cities'],SORT_REGULAR))!==count($tour['cities']))outing_reply(['ok'=>false,'error'=>'ქალაქების რიგი არასწორია.'],422);
            foreach($tour['cities'] as $city)if(!is_string($city)||!isset($cityNames[$city]))outing_reply(['ok'=>false,'error'=>'ქალაქი მიუწვდომელია.'],422);
            $extra['tourism']['cities']=array_values($tour['cities']);
        }
        foreach(['guideScope'=>['whole','stop'],'language'=>['ka','en','ru','other'],'assistance'=>['wheelchair','sight','physical','social']] as $field=>$values)if(isset($tour[$field])){if(!in_array($tour[$field],$values,true))outing_reply(['ok'=>false,'error'=>'ტურის დახმარების პარამეტრი არასწორია.'],422);$extra['tourism'][$field]=$tour[$field];}
        if(isset($tour['guideStop'])){
            $guideStop=is_string($tour['guideStop'])?$tour['guideStop']:'';
            if($guideStop!==''&&(!isset($tourPlaces[$guideStop])||!$isSelectedTourismPlace($guideStop)))outing_reply(['ok'=>false,'error'=>'მეგზურის ადგილი ტურში არ არის.'],422);
            $extra['tourism']['guideStop']=$guideStop;
        }
        if(isset($tour['breaks'])){
            if(!is_array($tour['breaks'])||count($tour['breaks'])>count($input['stops']??[]))outing_reply(['ok'=>false,'error'=>'შესვენებების რაოდენობა არასწორია.'],422);
            $foodRows=[];require_once __DIR__.'/app/Data/MapsStore.php';
            foreach(MapsStore::read(__DIR__.'/osm_places.json') as $p)if(in_array($p['category']??'',['cafe','restaurant','bar','fast_food','food','bakery'],true))$foodRows[(string)$p['id']]=$p;
            $breaks=[];$seenBreaks=[];
            foreach($tour['breaks'] as $break){
                if(!is_array($break))outing_reply(['ok'=>false,'error'=>'შესვენების მონაცემები არასწორია.'],422);
                if(isset($break['venueId'])&&!is_string($break['venueId'])&&!is_int($break['venueId']))outing_reply(['ok'=>false,'error'=>'კვების ობიექტის კოდი არასწორია.'],422);
                $after=is_string($break['afterId']??null)?$break['afterId']:'';$minutes=$break['minutes']??0;$kind=$break['kind']??'';$venue=(string)($break['venueId']??'');
                if(!isset($tourPlaces[$after])||!$isSelectedTourismPlace($after)||isset($seenBreaks[$after])||!in_array($minutes,[10,15,20,30,45,60],true)||!in_array($kind,['rest','food'],true))outing_reply(['ok'=>false,'error'=>'შესვენების მონაცემები არასწორია.'],422);
                if($kind==='food'&&$venue!==''){
                    if(!isset($foodRows[$venue]))outing_reply(['ok'=>false,'error'=>'კვების ობიექტი მიუწვდომელია.'],422);
                    $p=$tourPlaces[$after];$v=$foodRows[$venue];$lat1=deg2rad((float)$p['lat']);$lat2=deg2rad((float)$v['lat']);$dl=deg2rad((float)$v['lng']-(float)$p['lng']);
                    $metres=12742000*asin(min(1,sqrt(pow(sin(($lat2-$lat1)/2),2)+cos($lat1)*cos($lat2)*pow(sin($dl/2),2))));
                    if($metres>2000)outing_reply(['ok'=>false,'error'=>'კვების ობიექტი ადგილიდან 2 კმ-ზე შორსაა.'],422);
                }
                $seenBreaks[$after]=true;$breaks[]=['afterId'=>$after,'minutes'=>$minutes,'kind'=>$kind,'venueId'=>$kind==='food'?$venue:''];
            }
            $extra['tourism']['breaks']=$breaks;
        }
    }
    $choices=['type'=>['wheelchair','sight','physical','social'],'contact'=>['call','sms','chat'],'language'=>['ka','en','ru','other'],'wheelchair'=>['none','manual','electric','scooter'],'vehicle'=>['no','yes'],'animal'=>['no','yes'],'sign'=>['no','preferred','required'],'time-flexibility'=>['fixed','30min','1hour','flexible'],'urgency'=>['normal','soon','urgent']];
    foreach($choices as $key=>$allowed){if(isset($d[$key])){if($key==='language'&&is_string($d[$key])){$langs=explode(',',$d[$key]);if(!$langs||count($langs)>count($allowed)||count(array_unique($langs))!==count($langs)||array_diff($langs,$allowed))outing_reply(['ok'=>false,'error'=>'მოთხოვნის მონაცემები არასწორია.'],422);$extra[$key]=implode(',',$langs);continue;}if(!in_array($d[$key],$allowed,true))outing_reply(['ok'=>false,'error'=>'მოთხოვნის მონაცემები არასწორია.'],422);$extra[$key]=$d[$key];}}
    if(isset($d['schedule_mode'])){if($d['schedule_mode']!=='total')outing_reply(['ok'=>false,'error'=>'დროის ფორმატი არასწორია.'],422);$extra['schedule_mode']='total';}
    if(isset($d['stop_assistance'])){
        if(!is_array($d['stop_assistance'])||count($d['stop_assistance'])>(isset($extra['tourism'])?count($input['stops']??[]):12))outing_reply(['ok'=>false,'error'=>'ობიექტების დახმარების მონაცემები არასწორია.'],422);
        $help=[];$seen=[];foreach($d['stop_assistance'] as $row){if(!is_array($row))outing_reply(['ok'=>false,'error'=>'დახმარების მონაცემები არასწორია.'],422);$pid=(int)($row['place_id']??0);$type=(string)($row['type']??'');if($pid<1||isset($seen[$pid])||!in_array($type,$choices['type'],true))outing_reply(['ok'=>false,'error'=>'აირჩიე ობიექტის დახმარების ტიპი.'],422);$seen[$pid]=true;$help[]=['place_id'=>$pid,'type'=>$type];}$extra['stop_assistance']=$help;
    }
    foreach(['name'=>140,'phone'=>60] as $key=>$limit){if(isset($d[$key]))$extra[$key]=outing_text($d[$key],$limit);}
    return array_merge($extra,['meeting_lat'=>$lat,'meeting_lng'=>$lng,'start_time'=>$time,'meeting_point'=>outing_text($d['meeting_point']??'',240),'guide_scope'=>$scope,'guide_stop_id'=>$guideStopId,'guide_minutes'=>$minutes,'guide_note'=>outing_text($d['guide_note']??'',1000)]);
}
function outing_plan_hash(array $stops,array $needs,string $date,array $details): string { if(($details['meeting_lat']??null)===null&&($details['meeting_lng']??null)===null)unset($details['meeting_lat'],$details['meeting_lng']);return hash('sha256',json_encode([$stops,$needs,$date,$details],JSON_UNESCAPED_UNICODE)); }
function outing_create_guide(PDO $db,array $plan,string $actor,array $places): array {
    require_once __DIR__.'/app/Support/FeatureGate.php';if(!maps_feature_enabled('companion'))outing_reply(['ok'=>false,'error'=>'მეგზურის სერვისი დროებით გამორთულია.'],503);
    $person=outing_person($db,$actor);if(($person['role']??'')!=='requester')outing_reply(['ok'=>false,'error'=>'მეგზურის მოთხოვნა შეუძლიათ დახმარების მომთხოვნებს.'],403);
    if(empty($person['phone'])&&empty(outing_logistics($db,$plan['id'])['phone']))outing_reply(['ok'=>false,'error'=>'პროფილში დაამატე საკონტაქტო ტელეფონი.'],422);
    $d=outing_logistics($db,$plan['id']);$stops=json_decode($plan['stops_json'],true)?:[];$needs=json_decode($plan['needs_json'],true)?:[];
    if(($d['tourism']['budget']??0)>1440&&($d['guide_scope']??'none')==='whole')outing_reply(['ok'=>false,'error'=>'მრავალდღიანი ტურისთვის აირჩიე მეგზურის დახმარება კონკრეტულ ადგილზე.'],422);
    if(!in_array($d['guide_scope']??'none',['whole','stop'],true)||!$plan['visit_date']||empty($d['start_time'])||empty($d['meeting_point']))outing_reply(['ok'=>false,'error'=>'მეგზურისთვის აირჩიე თარიღი, შეხვედრის დრო და ადგილი.'],422);
    $start=DateTimeImmutable::createFromFormat('!Y-m-d H:i',$plan['visit_date'].' '.$d['start_time'],new DateTimeZone('Asia/Tbilisi'));
    if(!$start||$start<new DateTimeImmutable('now',new DateTimeZone('Asia/Tbilisi')))outing_reply(['ok'=>false,'error'=>'მეგზურის შეხვედრის დრო მომავალში უნდა იყოს.'],422);
    $selected=$stops[0]['place_id'];if($d['guide_scope']==='stop')$selected=$d['guide_stop_id'];
    if(!in_array($selected,array_column($stops,'place_id'),true)||!isset($places[$selected]))outing_reply(['ok'=>false,'error'=>'აირჩიე გეგმის ერთ-ერთი გაჩერება.'],422);
    if(($places[$selected]['category']??'')==='parking'||($places[$selected]['companionEnabled']??true)===false)outing_reply(['ok'=>false,'error'=>'პარკირების ადგილებზე მეგზურის მოთხოვნა არ არის ხელმისაწვდომი.'],422);
    $totalMode=($d['schedule_mode']??'')==='total';$stopHelp=$d['stop_assistance']??[];
    if($totalMode&&$d['guide_scope']==='stop'){
        if(!$stopHelp)outing_reply(['ok'=>false,'error'=>'აირჩიე დახმარება მინიმუმ ერთ ობიექტზე.'],422);
        foreach($stopHelp as $row){if(!in_array($row['place_id'],array_column($stops,'place_id'),true))outing_reply(['ok'=>false,'error'=>'დახმარება აირჩიე მარშრუტის ობიექტებიდან.'],422);if(($places[$row['place_id']]['category']??'')==='parking')outing_reply(['ok'=>false,'error'=>'პარკირების ადგილებზე მეგზურის მოთხოვნა არ არის ხელმისაწვდომი.'],422);}
        if($selected!==$stopHelp[0]['place_id'])outing_reply(['ok'=>false,'error'=>'თანხლების ობიექტი არასწორია.'],422);
    }
    $minimum=$d['guide_scope']==='whole'?array_sum(array_column($stops,'minutes')):(int)($stops[array_search($selected,array_column($stops,'place_id'),true)]['minutes']??30);
    if(!$totalMode&&$d['guide_minutes']<$minimum)outing_reply(['ok'=>false,'error'=>'მეგზურისთვის არჩეული დრო გაჩერებების ხანგრძლივობაზე ნაკლებია. აირჩიე მეტი დრო და გაითვალისწინე გადაადგილებაც.'],422);
    $venue=$places[$selected];$end=$start->modify('+'.$d['guide_minutes'].' minutes');
    $helpById=array_column($stopHelp,'type','place_id');
    $isEnglish=($d['language']??'ka')==='en';
    $snapshot=[];foreach($stops as $s){$p=$places[$s['place_id']]??[];$snapshot[]=['place_id'=>$s['place_id'],'tourism_id'=>!empty($d['tourism'])?($p['tourism_id']??''):'','title'=>($isEnglish?($p['titleEN']??$p['titleGE']??''):($p['titleGE']??$p['titleEN']??'')),'minutes'=>$s['minutes']??30,'assistance_type'=>$helpById[$s['place_id']]??''];}
    $route=implode(' → ',array_map(static function($s)use($totalMode,$isEnglish){return $s['title'].($totalMode?'':' ('.$s['minutes'].($isEnglish?' min)':' წთ)'));},$snapshot));
    $helpLabels=$isEnglish?['wheelchair'=>'Wheelchair assistance','sight'=>'Orientation and navigation','physical'=>'Physical assistance','social'=>'Communication and social support']:['wheelchair'=>'ეტლით თანხლება','sight'=>'მხედველობის ასისტენცია და ნავიგაცია','physical'=>'ფიზიკური დახმარება და საფეხურები','social'=>'კომუნიკაცია და სოციალიზაცია'];$helpSummary=[];foreach($snapshot as $stop){if($stop['assistance_type'])$helpSummary[]=$stop['title'].': '.$helpLabels[$stop['assistance_type']];}
    if($helpSummary)$route.=($isEnglish?'. Assistance at stops: ':'. დახმარება ობიექტებზე: ').implode('; ',$helpSummary);
    $db->beginTransaction();
    try{
        $lock=$db->prepare('SELECT * FROM outing_plans WHERE id=? FOR UPDATE');$lock->execute([$plan['id']]);$current=$lock->fetch();
        if(!$current||outing_plan_hash(json_decode($current['stops_json'],true)?:[],json_decode($current['needs_json'],true)?:[],$current['visit_date'],outing_logistics($db,$plan['id']))!==outing_plan_hash($stops,$needs,$plan['visit_date'],$d)){$db->rollBack();outing_reply(['ok'=>false,'error'=>'გეგმა შეიცვალა. განაახლე და სცადე ხელახლა.'],409);}
        $old=outing_guide($db,$plan['id']);if(in_array($old['status']??'',['pending','offered','accepted'],true)){ $db->rollBack();outing_reply(['ok'=>false,'error'=>'ამ გასვლაზე მეგზურის აქტიური მოთხოვნა უკვე არსებობს.'],409); }
        $id='outing_'.bin2hex(random_bytes(10));
        $venueTitle = $isEnglish ? ($venue['titleEN'] ?? $venue['titleGE']) : ($venue['titleGE'] ?? $venue['titleEN']);
        $stopCount = count($snapshot);
        $title = $stopCount > 1 && $d['guide_scope'] === 'whole'
            ? ($isEnglish ? 'Tour: ' : 'გასვლა: ').$plan['title']
            : $venueTitle;
        if (array_filter(array_column($snapshot, 'tourism_id'))) {
            if ($stopCount === 1) {
                $title = ($isEnglish ? 'Tour · ' : 'ტური · ').$venueTitle;
            } else {
                $title = $isEnglish ? 'Tour at '.$stopCount.' places' : 'ტური '.$stopCount.' ობიექტზე';
            }
        }
        $waiting=outing_waiting_for_members($db,$plan['id']);$request=['outing_waiting'=>$waiting,'id'=>$id,'requester_id'=>$actor,'place_id'=>$selected,'place_title'=>$title,'user_name'=>$person['full_name']??$person['username']??'','user_phone'=>$person['phone'],'assistance_type'=>in_array('wheelchair',$needs,true)?'physical':(in_array('visually_impaired',$needs,true)?'orientation':'social'),'date_time'=>$start->format('Y-m-d').' ('.$start->format('H:i').' - '.$end->format('H:i').')','start_time'=>$start->format('H:i'),'end_time'=>$end->format('H:i'),'hours_calculated'=>round($d['guide_minutes']/60,2),'meeting_point'=>$d['meeting_point'],'comment'=>'გასვლის გაჩერებები: '.$route.'. '.$d['guide_note'],'contact_method'=>'chat','communication_language'=>'ka','wheelchair_type'=>in_array('wheelchair',$needs,true)?($person['wheelchair_sub_type']??'manual'):'none','adapted_vehicle'=>'no','assistance_animal'=>($person['blind_sub_type']??'')==='guide_dog'?'yes':'no','sign_language'=>in_array('hearing_impaired',$needs,true)?'preferred':'no','time_flexibility'=>'fixed','urgency'=>'normal','status'=>'pending','volunteer_name'=>'','volunteer_phone'=>'','timestamp'=>time(),'lat'=>$venue['lat']??0,'lng'=>$venue['lng']??0,'start_lat'=>$d['meeting_lat']??0,'start_lng'=>$d['meeting_lng']??0,'outing_id'=>$plan['id'],'outing_title'=>$plan['title'],'outing_stops'=>$snapshot,'outing_scope'=>$d['guide_scope'],'outing_assistance'=>$stopHelp];
        // Keep the selections from the companion form in the generated mission.
        if($isEnglish)$request['comment']='Tour stops: '.$route.'. '.$d['guide_note'];
        $requestFields=['type'=>'assistance_type','contact'=>'contact_method','language'=>'communication_language','wheelchair'=>'wheelchair_type','vehicle'=>'adapted_vehicle','animal'=>'assistance_animal','sign'=>'sign_language','time-flexibility'=>'time_flexibility','urgency'=>'urgency','name'=>'user_name','phone'=>'user_phone'];
        foreach($requestFields as $key=>$target){if(isset($d[$key])&&$d[$key]!=='')$request[$target]=$d[$key];}
        imv_request_code_lock($db);$request['request_code']=imv_request_code_new($db);
        $q=$db->prepare('INSERT INTO volunteer_requests(id,payload,requester_id,volunteer_id,place_id,status,event_time) VALUES(?,?,?,?,?,?,?)');$q->execute([$id,json_encode($request,JSON_UNESCAPED_UNICODE),$actor,'',$selected,'pending',$request['date_time']]);
        $q=$db->prepare('INSERT INTO outing_guides(plan_id,request_id,plan_hash) VALUES(?,?,?) ON DUPLICATE KEY UPDATE request_id=VALUES(request_id),plan_hash=VALUES(plan_hash),created_at=CURRENT_TIMESTAMP');$q->execute([$plan['id'],$id,outing_plan_hash($stops,$needs,$plan['visit_date'],$d)]);$db->commit();
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}finally{imv_request_code_unlock($db);}
    try{require_once __DIR__.'/notification-center-helper.php';imv_notice_schema($db);imv_notice_request($db,[],$request);}catch(Throwable $e){error_log('Outing notification center: '.$e->getMessage());}
    if(!$waiting&&!defined('OUTING_TEST_MODE')){try{require_once __DIR__.'/push_helper.php';maps_push_notify(['exclude_user_id'=>$actor],'ახალი მეგზურის მოთხოვნა','დეტალების სანახავად გახსენით აპი.','new_request',$id);}catch(Throwable $e){error_log('Outing notification delivery failed');}}
    return ['id'=>$id,'status'=>'pending'];
}
