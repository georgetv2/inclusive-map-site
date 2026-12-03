<?php
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }
function ee_text($value,int $limit=4000): string { return mc_text($value,$limit); }
function ee_number($value,float $min,float $max): float { if(!is_numeric($value)||(float)$value<$min||(float)$value>$max)throw new InvalidArgumentException('რიცხვი დასაშვებ დიაპაზონში მიუთითეთ.');return (float)$value; }
function ee_choice($value,array $values): string { if(!in_array($value,$values,true))throw new InvalidArgumentException('არჩეული მნიშვნელობა არასწორია.');return $value; }
function ee_local_photo($value): string { $url=mc_url(ee_text($value,1000));if(preg_match('#^https://(?:www\.)?inclusivemap\.app(/[^?\#]*)$#',$url,$match))$url=$match[1];if($url!==''&&!preg_match('#^/?(?:uploads|assets|images)/[a-zA-Z0-9_./-]+$#',$url))throw new InvalidArgumentException('აირჩიეთ საიტზე ატვირთული ფოტო.');if(strpos($url,'..')!==false)throw new InvalidArgumentException('ფოტოს მისამართი არასწორია.');return ltrim($url,'/'); }
function ee_account(array &$rows,string $id,array $input): void {
    $index=null;foreach($rows as$i=>$row)if((string)$row['id']===$id)$index=$i;if($index===null)throw new RuntimeException('მომხმარებელი ვერ მოიძებნა.');
    $next=$rows[$index];
    foreach(['full_name','username','phone','email','bio']as$key)if(array_key_exists($key,$input))$next[$key]=ee_text($input[$key],$key==='bio'?4000:200);
    if($next['full_name']===''||$next['username']==='')throw new InvalidArgumentException('სახელი და მომხმარებლის სახელი აუცილებელია.');
    if(($next['email']??'')!==''&&!filter_var($next['email'],FILTER_VALIDATE_EMAIL))throw new InvalidArgumentException('ელფოსტის მისამართი არასწორია.');
    foreach($rows as$row)if((string)$row['id']!==$id){foreach(['username','email']as$key)if(($next[$key]??'')!==''&&mb_strtolower($next[$key])===mb_strtolower((string)($row[$key]??'')))throw new InvalidArgumentException('ეს მომხმარებლის სახელი ან ელფოსტა უკვე გამოიყენება.');}
    if(isset($input['age']))$next['age']=(int)ee_number($input['age']===''?0:$input['age'],0,130);
    if(isset($input['role']))$next['role']=ee_choice($input['role'],['requester','volunteer','admin']);
    foreach(['completed_missions','volunteer_hours']as$key)if(array_key_exists($key,$input))$next[$key]=ee_number($input[$key]===''?0:$input[$key],0,1000000);
    $previous=$rows[$index];
    $password=$input['new_password']??'';
    if($password!==''){
        require_once dirname(__DIR__).'/security-controls.php';
        if(!is_string($password)||!maps_security_password_valid($password))throw new InvalidArgumentException('ახალი პაროლი მინიმუმ 10 სიმბოლოს უნდა შეიცავდეს.');
        if($password!==($input['confirm_password']??''))throw new InvalidArgumentException('პაროლები ერთმანეთს არ ემთხვევა.');
        $next['password_hash']=password_hash($password,PASSWORD_DEFAULT);
    }
    $emailChanged=strcasecmp((string)($next['email']??''),(string)($previous['email']??''))!==0;
    if($emailChanged)unset($next['email_verified_at']);
    if($password!==''||$emailChanged||($next['role']??'')!==($previous['role']??'')){
        $next['password_changed_at']=microtime(true);
        unset($next['pending_email_change']);
    }
    $rows[$index]=$next;
}
function ee_hours(array &$place,array $input): void {
    $mode=ee_choice($input['hours_mode']??'existing',['existing','unknown','schedule']);if($mode==='existing')return;
    if($mode==='unknown'){unset($place['openingHoursSchedule']);$place['openingHoursUnknown']=true;return;}
    $schedule=[];foreach(range(0,6)as$day){$row=$input['hours'][$day]??[];$state=ee_choice($row['state']??'closed',['closed','open','all_day']);if($state==='closed')continue;if($state==='all_day'){$schedule[$day]=[0,24];continue;}$range=[];foreach(['start','end']as$key){$time=(string)($row[$key]??'');if(!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/',$time))throw new InvalidArgumentException('სამუშაო საათებში მიუთითეთ გახსნის და დახურვის დრო.');[$h,$m]=array_map('intval',explode(':',$time));$range[]=$h+$m/60;}if($range[0]===$range[1])throw new InvalidArgumentException('ერთნაირი დროის ნაცვლად აირჩიეთ „24 საათი“.');$schedule[$day]=$range;}
    $place['openingHoursSchedule']=$schedule;$place['openingHoursUnknown']=false;$place['hoursTextGE']=ee_text($input['hoursTextGE']??'',500);$place['hoursTextEN']=ee_text($input['hoursTextEN']??'',500);
}
function ee_mission(array &$row,array $input,array $users,array $places): void {
    $previous=$row;
    foreach(['requester_id','volunteer_id']as$key)if(array_key_exists($key,$input)){ $uid=(string)$input[$key];if($key==='requester_id'&&$uid==='')throw new InvalidArgumentException('აირჩიეთ მოთხოვნის ავტორი.');$person=null;foreach($users as$u)if((string)$u['id']===$uid)$person=$u;if($uid!==''&&!$person)throw new InvalidArgumentException('მომხმარებელი ვერ მოიძებნა.');$row[$key]=$uid;}
    if(isset($input['place_id'])){$pid=(int)$input['place_id'];$found=null;foreach($places as$p)if((int)$p['id']===$pid)$found=$p;if($pid&&!$found)throw new InvalidArgumentException('ობიექტი ვერ მოიძებნა.');$row['place_id']=$pid;}
    foreach(array_merge(array_keys(mc_mission_fields()),['place_title','user_name','user_phone','volunteer_name','volunteer_phone','user_avatar','volunteer_avatar'])as$key)if(array_key_exists($key,$input)){if(in_array($key,['lat','start_lat'],true))$row[$key]=mc_coordinate($input[$key],90);elseif(in_array($key,['lng','start_lng'],true))$row[$key]=mc_coordinate($input[$key],180);elseif($key==='hours_calculated')$row[$key]=ee_number($input[$key],0,100000);elseif(str_ends_with($key,'avatar'))$row[$key]=mc_url(ee_text($input[$key],1000));else$row[$key]=ee_text($input[$key]);}
    if(isset($input['status']))$row['status']=ee_choice($input['status'],['pending','offered','accepted','completed','cancelled']);
    if(isset($input['volunteer_age']))$row['volunteer_age']=(int)ee_number($input['volunteer_age']===''?0:$input['volunteer_age'],0,130);
    foreach(['volunteer_confirmed_meeting','requester_confirmed_meeting','volunteer_confirmed_complete','requester_confirmed_complete']as$key)$row[$key]=isset($input[$key]);
    foreach(['requester_id'=>'user','volunteer_id'=>'volunteer']as$key=>$prefix)if((string)($previous[$key]??'')!==(string)($row[$key]??'')){
        $person=[];foreach($users as$user)if((string)$user['id']===(string)$row[$key])$person=$user;
        $row[$prefix.'_name']=$person['full_name']??$person['username']??'';$row[$prefix.'_phone']=$person['phone']??'';$row[$prefix.'_avatar']=$person['avatar']??'';
        if($prefix==='volunteer')$row['volunteer_age']=(int)($person['age']??0);
        foreach(['volunteer_confirmed_meeting','requester_confirmed_meeting','volunteer_confirmed_complete','requester_confirmed_complete']as$confirmation)$row[$confirmation]=false;
    }
    if((string)($previous['place_id']??'')!==(string)($row['place_id']??''))foreach($places as$place)if((string)$place['id']===(string)$row['place_id']){$row['place_title']=$place['titleGE']??$place['titleEN']??'';$row['lat']=$place['lat'];$row['lng']=$place['lng'];}
}

function ee_save_mission(string $id, array $input, array $users, array $places, bool $legacy = false): void {
    $db = MapsDatabaseConnection::get();
    $db->beginTransaction();
    try {
        $query = $db->prepare('SELECT payload FROM volunteer_requests WHERE id=? FOR UPDATE');
        $query->execute([$id]);
        $raw = $query->fetchColumn();
        if ($raw === false) throw new DomainException('მისია ვერ მოიძებნა.');
        $previous = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        if ($legacy) {
            foreach (['volunteer_confirmed_meeting', 'requester_confirmed_meeting'] as $field) {
                if (!empty($previous[$field])) $input[$field] = true;
            }
        }
        $row = $previous;
        ee_mission($row, $input, $users, $places);

        $requesterChanged = (string)($row['requester_id'] ?? '') !== (string)($previous['requester_id'] ?? '');
        $volunteerChanged = (string)($row['volunteer_id'] ?? '') !== (string)($previous['volunteer_id'] ?? '');
        $early = ['pending', 'offered'];
        $oldStatus = $previous['status'] ?? '';
        $newStatus = $row['status'] ?? '';
        $reopened = $oldStatus !== $newStatus && in_array($newStatus, $early, true);
        if ($requesterChanged && !empty($previous['outing_id'])) {
            throw new DomainException('ჯგუფური გასვლის მისიის ავტორის შეცვლა შეუძლებელია.');
        }
        if ($requesterChanged || $volunteerChanged || $reopened) {
            $history = $db->prepare("SELECT 1 FROM chat_messages WHERE request_id IN (?,?)
                AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(payload,'$.event_type')), '') <> 'offered' LIMIT 1");
            $history->execute([$id, 'group:' . $id]);
            if (!in_array($oldStatus, $early, true) || $history->fetchColumn()) {
                throw new DomainException('მისიის ისტორიის დასაცავად მონაწილეების შეცვლა ან მისიის მოლოდინის რეჟიმში დაბრუნება შეუძლებელია.');
            }
        }
        $save = $db->prepare('UPDATE volunteer_requests SET payload=?, requester_id=?, volunteer_id=?, place_id=?, status=?, event_time=? WHERE id=?');
        $save->execute([json_encode($row, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $row['requester_id'] ?? null,
            $row['volunteer_id'] ?? null, $row['place_id'] ?? null, $row['status'] ?? null, $row['date_time'] ?? null, $id]);
        $db->commit();
    } catch (Throwable $error) {
        $db->rollBack();
        throw $error;
    }
}

if ($_SERVER['REQUEST_METHOD']!=='POST'||!isset($_POST['entity_action']))return;
try {
    if(!hash_equals((string)($_SESSION['csrf_token']??''),(string)($_POST['csrf_token']??''))||empty($_SESSION['csrf_token']))throw new RuntimeException('განაახლეთ გვერდი და სცადეთ ხელახლა.');
    $action=(string)$_POST['entity_action'];$id=(string)($_POST['record_id']??'');
    if($action==='account'){
        MapsStore::edit(USERS_PATH,function(&$rows)use($id){ee_account($rows,$id,$_POST);});$users=MapsStore::read(USERS_PATH);
    }elseif($action==='place_info'){
        $input=$_POST['place']??[];$new=$id==='new';
        MapsStore::edit(DB_PATH,function(&$rows)use(&$id,$input,$new){$index=null;foreach($rows as$i=>$row)if((string)$row['id']===$id)$index=$i;if(!$new&&$index===null)throw new RuntimeException('ობიექტი ვერ მოიძებნა.');$row=$new?['id'=>max(array_merge([0],array_column($rows,'id')))+1,'features'=>[],'verified'=>false]:$rows[$index];foreach(['titleGE','titleEN','addressGE','addressEN','city','googlePlaceId','accessibilitySource','accessibilitySourceUrl','accessibilityInterpretation','addressOriginal','addressCheckedAt','rampSource']as$key)if(array_key_exists($key,$input))$row[$key]=ee_text($input[$key]);if(array_key_exists('googleMapsLink',$input)){
            $googleMapsLink=maps_security_google_maps_link($input['googleMapsLink']);
            if($googleMapsLink===null)throw new InvalidArgumentException('მიუთითეთ Google Maps-ის მოქმედი ბმული.');
            $row['googleMapsLink']=$googleMapsLink;
        }
        if(array_key_exists('venuePhotoUrl',$input))$row['venuePhotoUrl']=mc_url(ee_text($input['venuePhotoUrl'],2000));
        if(empty($row['titleGE']))throw new InvalidArgumentException('ობიექტის სახელი აუცილებელია.');$cats=array_column(MapsStore::read(CATS_PATH),'id');$row['category']=ee_choice($input['category']??'',array_merge($cats,['other']));$row['lat']=mc_coordinate($input['lat']??'',90);$row['lng']=mc_coordinate($input['lng']??'',180);if($row['lat']===null||$row['lng']===null)throw new InvalidArgumentException('მიუთითეთ ობიექტის მდებარეობა.');if($new){$rows[]=$row;$id=(string)$row['id'];}else$rows[$index]=$row;});$places=MapsStore::read(DB_PATH);$_GET['edit']=$id;
    }elseif($action==='place_access'){
        require_once __DIR__.'/place-access-editor.php';mc_write_record(DB_PATH,$id,function(&$row){ee_update_access($row,$_POST);});$places=MapsStore::read(DB_PATH);
    }elseif($action==='place_access_visibility'){
        $selection = $_POST['place_extra_access'] ?? [];
        if (!is_array($selection)) throw new InvalidArgumentException('ადაპტაციების არჩევანი არასწორია.');
        $extra = MapsVenueAccessVisibility::selection($selection);
        mc_write_record(DB_PATH, $id, static function (array &$row) use ($extra): void {
            if ($extra) $row['extraVisibleAccess'] = $extra;
            else unset($row['extraVisibleAccess']);
        });
        $places = MapsStore::read(DB_PATH);
    }elseif($action==='place_hours'){
        mc_write_record(DB_PATH,$id,function(&$row){ee_hours($row,$_POST);});$places=MapsStore::read(DB_PATH);
    }elseif($action==='place_upload'){
        $known=array_column(MapsStore::read(DB_PATH),'id');if(!in_array((int)$id,$known,true))throw new RuntimeException('ობიექტი ვერ მოიძებნა.');$batch=$_FILES['place_photo']??[];$count=0;$fail=[];foreach(($batch['name']??[])as$i=>$name){$file=[];foreach(['name','tmp_name','size','error','type']as$key)$file[$key]=$batch[$key][$i]??null;if($file['error']===UPLOAD_ERR_NO_FILE)continue;try{place_photo_save_upload($file,(int)$id,(string)($_POST['place_photo_category']??''),'admin',true);$count++;}catch(Throwable$e){$fail[]=$name;}}if(!$count&&!$fail)throw new InvalidArgumentException('აირჩიეთ ფოტოები.');$uploadMessage='დაემატა '.$count.' ფოტო.'.($fail?' ვერ აიტვირთა: '.implode(', ',$fail):'');if($fail)$msg_type='error';
    }elseif($action==='mission'){
        ee_save_mission($id, $_POST['mission'] ?? [], $users, $places);
        $volunteer_requests=MapsStore::read(REQUESTS_PATH);
    }elseif($action==='volunteer_review'){
        throw new InvalidArgumentException('ავტორის ქულის შეცვლა დაუშვებელია. გამოიყენეთ შეფასებების განყოფილებაში დასაბუთებული დამალვა ან აღდგენა.');
    }elseif($action==='scan'){
        mc_write_record(SCANS_PATH,$id,function(&$row){foreach(['ai_title','ai_category','ai_status','ai_analysis','user_address','user_comment']as$key)if(isset($_POST[$key]))$row[$key]=ee_text($_POST[$key],10000);if(isset($_POST['ai_features']))$row['ai_features']=array_values(array_filter(array_map(static function($v){return ee_text($v,200);},preg_split('/[\r\n,]+/',(string)$_POST['ai_features']))));foreach(['lat'=>90,'lng'=>180]as$key=>$max)$row[$key]=mc_coordinate($_POST[$key]??'',$max);});$scans=MapsStore::read(SCANS_PATH);
    }elseif($action==='business'){
        mc_write_record(PLACE_REQUESTS_PATH,$id,function(&$row){foreach(['org_name','contact_name','contact_email','contact_phone','request_address','request_details']as$key)if(array_key_exists($key,$_POST))$row[$key]=ee_text($_POST[$key]);
            if (array_key_exists('google_maps_link', $_POST) && $_POST['google_maps_link'] !== ($row['google_maps_link'] ?? '')) {
                $link = maps_security_google_maps_link($_POST['google_maps_link']);
                if ($link === null) throw new InvalidArgumentException('Google Maps ბმული არასწორია.');
                $row['google_maps_link'] = $link;
            }
            if(isset($_POST['request_kind']))$row['request_kind']=ee_choice($_POST['request_kind'],['add','edit','claim','review']);if(isset($_POST['features_present']))$row['requested_features']=array_values(array_intersect(['wheelchair','ramp','seating','toilet','parking','braille','path'],(array)($_POST['requested_features']??[])));if(isset($_POST['addresses'])&&is_array($_POST['addresses']))foreach($_POST['addresses']as$i=>$address){if(!isset($row['addresses'][$i]))continue;foreach(['titleGE','titleEN','addressGE','addressEN','category']as$key)if(isset($address[$key]))$row['addresses'][$i][$key]=ee_text($address[$key]);foreach(['lat'=>90,'lng'=>180]as$key=>$max)$row['addresses'][$i][$key]=mc_coordinate($address[$key]??'',$max);if(isset($address['photo']))$row['addresses'][$i]['photo']=mc_url(ee_text($address['photo']));if(isset($address['features']))$row['addresses'][$i]['features']=array_values(array_filter(array_map('trim',explode(',',ee_text($address['features'])))));}if($row['contact_email']!==''&&!filter_var($row['contact_email'],FILTER_VALIDATE_EMAIL))throw new InvalidArgumentException('ელფოსტა არასწორია.');});$place_requests=MapsStore::read(PLACE_REQUESTS_PATH);
    }elseif($action==='barrier'){
        $category=ee_choice($_POST['category']??'',['stairs_no_ramp','blocked_path','damaged_ramp','broken_traffic_light','inaccessible_door','inaccessible_toilet','other_barrier']);$severity=ee_choice($_POST['severity']??'',['warning','critical']);$status=ee_choice($_POST['status']??'',['pending','verified','in_progress','resolved','rejected']);manager_db()->prepare('UPDATE barrier_reports SET category=?,severity=?,address=?,description=?,latitude=?,longitude=?,status=?,moderator_note=? WHERE id=?')->execute([$category,$severity,ee_text($_POST['address']??'',255),ee_text($_POST['description']??'',10000),mc_coordinate($_POST['latitude']??'',90),mc_coordinate($_POST['longitude']??'',180),$status,ee_text($_POST['moderator_note']??''),$id]);
    }else throw new InvalidArgumentException('მოქმედება არასწორია.');
    $message=$uploadMessage??'ცვლილებები შენახულია.';
}catch(Throwable $e){$message=$e instanceof InvalidArgumentException||$e instanceof DomainException?$e->getMessage():'შენახვა ვერ მოხერხდა.';$msg_type='error';error_log('Manager record: '.$e->getMessage());}
