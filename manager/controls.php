<?php
require_once dirname(__DIR__) . '/image-storage.php';
// Included only after manager/bootstrap.php has checked the administrator session and CSRF token.
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }
if ($_SERVER['REQUEST_METHOD']==='POST' && (empty($_SESSION['csrf_token']) || !hash_equals((string)$_SESSION['csrf_token'],(string)($_POST['csrf_token']??'')))) { http_response_code(403); exit('Invalid request token'); }
function mc_escape($value): string { return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8'); }
function mc_defaults(): array {
    static $defaults;
    if ($defaults !== null) return $defaults;
    $query = MapsDatabaseConnection::get()->prepare('SELECT payload FROM site_content_defaults WHERE content_key=?');
    $query->execute(['site']);
    $raw = $query->fetchColumn();
    if ($raw === false) throw new RuntimeException('საწყისი შინაარსი ვერ მოიძებნა.');
    return $defaults = json_decode((string)$raw, true, 512, JSON_THROW_ON_ERROR);
}
function mc_text($value, int $limit = 4000): string { return mb_substr(trim((string)$value), 0, $limit, 'UTF-8'); }
function mc_save_config(array $config): void { if (!MapsStore::write(CONFIG_PATH, $config)) throw new RuntimeException('შენახვა ვერ მოხერხდა.'); }
function mc_profile_fields(): array { return ['avatar'=>'ავატარის ბმული','cover_theme'=>'ქავერი','disability_category'=>'საჭიროების კატეგორია','wheelchair_sub_type'=>'ეტლის ქვეკატეგორია','blind_sub_type'=>'მხედველობის დამხმარე საშუალება','other_disability_text'=>'სხვა საჭიროება','wheelchair_type'=>'ეტლის ტიპი','wheelchair_width'=>'ეტლის სიგანე','wheelchair_length'=>'ეტლის სიგრძე','wheelchair_weight'=>'ეტლის წონა','wheelchair_max_ramp'=>'პანდუსის მაქსიმალური დახრა','special_notes'=>'დამატებითი შენიშვნა','languages'=>'ენები','transport_type'=>'ტრანსპორტი','availability_schedule'=>'ხელმისაწვდომობის განრიგი']; }
function mc_mission_fields(): array { return ['meeting_point'=>'შეხვედრის ადგილი','date_time'=>'თარიღი და დრო','lat'=>'ობიექტის განედი','lng'=>'ობიექტის გრძედი','start_lat'=>'შეხვედრის განედი','start_lng'=>'შეხვედრის გრძედი','assistance_type'=>'დახმარების ტიპი','start_time'=>'დაწყების დრო','end_time'=>'დასრულების დრო','hours_calculated'=>'საათების რაოდენობა','comment'=>'შენიშვნა','contact_method'=>'კავშირის საშუალება','communication_language'=>'ენა','wheelchair_type'=>'ეტლის ტიპი','adapted_vehicle'=>'ადაპტირებული ტრანსპორტი','assistance_animal'=>'დამხმარე ცხოველი','sign_language'=>'ჟესტური ენა','time_flexibility'=>'დროის მოქნილობა','urgency'=>'გადაუდებლობა']; }
function mc_url(string $url): string {
    if ($url === '') return '';
    $decoded = rawurldecode($url);
    if (!str_contains($decoded, '\\') && !str_starts_with($decoded, '//')
        && preg_match('#^(?:/(?!/)|(?:assets|images|uploads)/)[^<>"\x00-\x20]*$#u', $url)) return $url;
    if (str_starts_with($url, 'https://') && maps_security_external_site_url($url) !== null) return $url;
    throw new InvalidArgumentException('მიუთითეთ საიტის ფაილის ბმული ან HTTPS მისამართი.');
}
function mc_coordinate($value, float $max) { if ($value === '') return null; if (!is_numeric($value) || abs((float)$value)>$max) throw new InvalidArgumentException('კოორდინატი არასწორია.'); return (float)$value; }
function mc_write_record(string $store, string $id, callable $change): void { MapsStore::edit($store, function (&$rows) use ($id, $change) { foreach ($rows as &$row) if ((string)($row['id']??'') === $id) { $change($row); return; } throw new RuntimeException('ჩანაწერი ვერ მოიძებნა.'); }); }
function mc_business_review(array &$requests, string $id, string $decision, int $placeId): void {
    foreach ($requests as &$request) if ((string)($request['id']??'') === $id && ($request['created_by']??'') === 'business_page') {
        if (!in_array($decision, ['pending','approved','rejected'], true)) throw new InvalidArgumentException('სტატუსი არასწორია.');
        if ($decision === 'approved') {
            $found = false; foreach (MapsStore::read(DB_PATH) as $place) if ((int)($place['id']??0) === $placeId) { $found=true; break; }
            if (!$found) throw new InvalidArgumentException('დამტკიცებამდე დაამატეთ ან შეასწორეთ ობიექტი და მიუთითეთ მისი ID.');
            $request['processed_place_id']=$placeId;
        }
        $request['review_status']=$decision; $request['review_note']=mc_text($_POST['review_note']??''); $request['reviewed_at']=date('c'); return;
    }
    throw new RuntimeException('ბიზნესის განაცხადი ვერ მოიძებნა.');
}
function mc_project_photo(array $upload, string $id): string {
    $error = (int)($upload['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($error === UPLOAD_ERR_NO_FILE) return '';
    if ($error !== UPLOAD_ERR_OK || !is_uploaded_file((string)($upload['tmp_name'] ?? ''))) {
        throw new InvalidArgumentException('ფოტოს ატვირთვა ვერ მოხერხდა.');
    }
    if ((int)($upload['size'] ?? 0) < 1 || (int)$upload['size'] > 5 * 1024 * 1024) {
        throw new InvalidArgumentException('ფოტო უნდა იყოს მაქსიმუმ 5 MB.');
    }
    $info = @getimagesize($upload['tmp_name']);
    $width = (int)($info[0] ?? 0);
    $height = (int)($info[1] ?? 0);
    $mime = (string)($info['mime'] ?? '');
    if ($width < 1 || $height < 1 || $width * $height > 12000000 || !in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        throw new InvalidArgumentException('აირჩიეთ JPG, PNG ან WebP ფოტო, მაქსიმუმ 12 მეგაპიქსელი.');
    }
    $load = ['image/jpeg' => 'imagecreatefromjpeg', 'image/png' => 'imagecreatefrompng', 'image/webp' => 'imagecreatefromwebp'][$mime];
    if (!function_exists($load) || !function_exists('imagecreatetruecolor')) throw new RuntimeException('Image processing is unavailable.');
    $source = @$load($upload['tmp_name']);
    if (!$source) throw new InvalidArgumentException('ფოტო ვერ წაიკითხა სერვერმა.');
    try {
        if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
            $exif = @exif_read_data($upload['tmp_name']);
            $angle = [3 => 180, 6 => -90, 8 => 90][(int)($exif['Orientation'] ?? 1)] ?? 0;
            if ($angle) {
                $rotated = imagerotate($source, $angle, 0);
                if ($rotated) { imagedestroy($source); $source = $rotated; }
            }
        }
        $width = imagesx($source);
        $height = imagesy($source);
        $scale = min(1, 1600 / max($width, $height));
        $newWidth = max(1, (int)round($width * $scale));
        $newHeight = max(1, (int)round($height * $scale));
        $canvas = imagecreatetruecolor($newWidth, $newHeight);
        imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
        $directory = dirname(__DIR__) . '/uploads/project-photos';
        if (!is_dir($directory) && !@mkdir($directory, 0755, true)) throw new RuntimeException('Photo directory is unavailable.');
        $extension = function_exists('imagewebp') ? 'webp' : 'jpg';
        $path = $directory . '/' . $id . '.' . $extension;
        $saved = $extension === 'webp' ? imagewebp($canvas, $path, 80) : imagejpeg($canvas, $path, 82);
        imagedestroy($canvas);
        if (!$saved) throw new RuntimeException('Photo could not be saved.');
        if (imv_image_storage_config()) {
            try { return imv_store_public_image('uploads/project-photos/' . $id . '.' . $extension, (string)file_get_contents($path)); }
            finally { @unlink($path); }
        }
        return '/uploads/project-photos/' . $id . '.' . $extension;
    } finally {
        imagedestroy($source);
    }
}


if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['mc_action'])) {
 try {
    $action=(string)$_POST['mc_action']; $id=(string)($_POST['record_id']??'');
    if ($action === 'project_feature') {
        if (empty($_SESSION['logged_in']) || empty($_SESSION['csrf_token']) || !hash_equals((string)$_SESSION['csrf_token'], (string)($_POST['csrf_token'] ?? ''))) throw new RuntimeException('წვდომა უარყოფილია.');
        $site_config['features']['projects'] = isset($_POST['projects_enabled']);
        mc_save_config($site_config);
    } elseif ($action === 'page') {
        $slug=(string)($_POST['page_slug']??''); $lang=(string)($_POST['page_lang']??'');
        if (!isset(mc_defaults()['pages'][$slug][$lang])) throw new InvalidArgumentException('გვერდი არასწორია.');
        $html=(string)($_POST['page_html']??''); if (strlen($html)>200000) throw new InvalidArgumentException('ტექსტი ზედმეტად დიდია.');
        $html=preg_replace('#<(script|iframe|object|embed)\b[^>]*>[\s\S]*?</\1\s*>#i','',$html);
        $html=preg_replace('/\s+on[a-z]+\s*=\s*(?:"[^"]*"|\x27[^\x27]*\x27|[^\s>]+)/iu','',$html);
        $html=preg_replace('/(?:javascript|vbscript)\s*:/iu','',$html);
        if ($slug==='business' && substr_count($html,'{{business_form}}')!==1) throw new InvalidArgumentException('ბიზნესის გვერდზე ერთხელ უნდა იყოს {{business_form}}. ეს განაცხადის ფორმას ინარჩუნებს.');
        if (isset($_POST['use_default'])) unset($site_config['managed_pages'][$slug][$lang]); else $site_config['managed_pages'][$slug][$lang]=$html;
        $site_config['managed_page_meta'][$slug][$lang]['title']=mc_text($_POST['page_title']??'',250); mc_save_config($site_config);
    } elseif ($action === 'interface') {
        $defaults=mc_defaults(); $lang=(string)($_POST['content_lang']??'ge'); if (!in_array($lang,['ge','en'],true)) throw new InvalidArgumentException('ენა არასწორია.');
        foreach (['member','volunteer'] as $role) foreach (($defaults['guide'][$lang][$role]??[]) as $index=>$stage) {
            foreach (['title','body','tip','image','desktop_image','mobile_image'] as $key) { $value=mc_text($_POST['guide'][$role][$index][$key]??($stage[$key]??'')); if (in_array($key,['desktop_image','mobile_image'],true)) $value=mc_url($value); if ($key==='image' && !preg_match('/^[a-z0-9-]+$/',$value)) throw new InvalidArgumentException('სურათის სახელი არასწორია.'); $site_config['managed_ui']['guide'][$lang][$role][$index][$key]=$value; }
        }
        foreach (($defaults['guide_words'][$lang]??[]) as $key=>$value) $site_config['managed_ui']['guide_words'][$lang][$key]=mc_text($_POST['guide_words'][$key]??$value);
        foreach (['places','volunteer'] as $mode) foreach (['desktop','mobile'] as $size) foreach (($defaults['hints'][$lang][$mode][$size]??[]) as $index=>$value) $site_config['managed_ui']['hints'][$lang][$mode][$size][$index]=mc_text($_POST['hints'][$mode][$size][$index]??$value);
        $replacements=[]; foreach (($_POST['copy_from']??[]) as $index=>$from) { $from=mc_text($from); $to=mc_text($_POST['copy_to'][$index]??''); if ($from!==''&&$to!=='') $replacements[$from]=$to; }
        $site_config['managed_ui']['copy'][$lang]=$replacements; mc_save_config($site_config);
    } elseif ($action === 'design') {
        foreach(['info_logo','info_banner']as$key)$site_config['managed_ui']['design'][$key]=mc_url(mc_text($_POST[$key]??'',1000));
        foreach (['text_color','muted_color','button_color','panel_color','pin_color','pin_color_light','mission_open_color','mission_offered_color','mission_confirmed_color','mission_completed_color'] as $key) { $v=(string)($_POST[$key]??''); if ($v!==''&&!preg_match('/^#[0-9a-fA-F]{6}$/',$v)) throw new InvalidArgumentException('ფერი არასწორია.'); $site_config['managed_ui']['design'][$key]=$v; }
        foreach (['pin_size'=>[24,56],'volunteer_pin_size'=>[24,56],'cluster_threshold'=>[0,5000]] as $key=>$range) { $v=$_POST[$key]??''; if ($v!==''&&(!ctype_digit((string)$v)||(int)$v<$range[0]||(int)$v>$range[1])) throw new InvalidArgumentException('ზომა/ლიმიტი არასწორია.'); $site_config['managed_ui']['design'][$key]=$v===''?'':(int)$v; }
        $css=mc_text($_POST['custom_css']??'',30000); if (stripos($css,'</style')!==false || strpos($css,'<')!==false) throw new InvalidArgumentException('მიუთითეთ მხოლოდ CSS.'); $site_config['managed_ui']['design']['custom_css']=$css; mc_save_config($site_config);
    } elseif ($action === 'ai') {
        $site_config['managed_ai']['scanner_instructions']=mc_text($_POST['scanner_instructions']??'',16000);
        $site_config['managed_ai']['instructions']=mc_text($_POST['ai_instructions']??'',16000);
        foreach (['ge','en'] as $lang) { $rows=[]; foreach (($_POST['quick_label'][$lang]??[]) as $index=>$label) { $question=mc_text($_POST['quick_question'][$lang][$index]??''); if (trim((string)$label)!==''&&$question!=='') $rows[]=['chat',mc_text($label,200),$question]; } $site_config['managed_ai']['quick_prompts'][$lang]=$rows; }
        mc_save_config($site_config);
    } elseif ($action === 'profile') {
        mc_write_record(USERS_PATH,$id,function (&$row) { foreach (mc_profile_fields() as $key=>$label) { $v=mc_text($_POST['profile'][$key]??''); if ($key==='avatar') $v=mc_url($v); $row[$key]=$v; } $row['uses_wheelchair']=isset($_POST['profile']['uses_wheelchair']); });
    } elseif ($action === 'profile_social' || $action === 'collection') {
        $known=array_column($users,null,'id');if(!isset($known[$id]))throw new InvalidArgumentException('მომხმარებელი ვერ მოიძებნა.');
        $db=manager_db();$db->beginTransaction();try{
            $s=$db->prepare('SELECT payload FROM community_profile_data WHERE user_id=? FOR UPDATE');$s->execute([$id]);$state=json_decode((string)($s->fetchColumn()?:'{}'),true)?:[];
            $state=array_replace(['visits'=>[],'collections'=>[],'visibility'=>['visits'=>false,'reviews'=>false,'friends'=>false]],$state);
            $placeIds=array_values(array_unique(array_filter(array_map('intval',explode(',',(string)($_POST['place_ids']??''))))));
            $knownPlaces=array_column(MapsStore::read(DB_PATH),null,'id');foreach($placeIds as$pid)if(!isset($knownPlaces[$pid]))throw new InvalidArgumentException('ობიექტის ID არასწორია.');
            if($action==='profile_social'){foreach(['visits','reviews','friends']as$key)$state['visibility'][$key]=isset($_POST['visibility'][$key]);$visits=[];foreach($placeIds as$pid)$visits[(string)$pid]=$state['visits'][(string)$pid]??date('Y-m-d');$state['visits']=$visits;}
            else{$cid=(string)($_POST['collection_id']??'');if(isset($_POST['remove_collection']))unset($state['collections'][$cid]);else{$cid=$cid?:bin2hex(random_bytes(8));$title=mc_text($_POST['collection_title']??'',140);if($title==='')throw new InvalidArgumentException('სათაური აუცილებელია.');if(count($placeIds)>50)throw new InvalidArgumentException('კოლექციაში მაქსიმუმ 50 ობიექტია.');$state['collections'][$cid]=['id'=>$cid,'title'=>$title,'public'=>isset($_POST['collection_public']),'place_ids'=>$placeIds];}}
            $db->prepare('INSERT INTO community_profile_data(user_id,payload) VALUES(?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload)')->execute([$id,json_encode($state,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);$db->commit();
        }catch(Throwable$e){if($db->inTransaction())$db->rollBack();throw $e;}
    } elseif ($action === 'friendship') {
        $other=(string)($_POST['friend_user']??'');$known=array_column($users,null,'id');if($id===$other||!isset($known[$id],$known[$other]))throw new InvalidArgumentException('მომხმარებლები არასწორია.');
        $pair=[$id,$other];sort($pair,SORT_STRING);[$a,$b]=$pair;$status=(string)($_POST['friend_status']??'none');if(!in_array($status,['none','pending','accepted'],true))throw new InvalidArgumentException('სტატუსი არასწორია.');
        manager_db()->prepare('INSERT INTO community_profile_friends(user_a,user_b,requester_id,status,blocked_a,blocked_b) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE status=VALUES(status),blocked_a=VALUES(blocked_a),blocked_b=VALUES(blocked_b)')->execute([$a,$b,$id,$status,isset($_POST['blocked_a'])?1:0,isset($_POST['blocked_b'])?1:0]);
    } elseif ($action === 'mission') {
        mc_write_record(REQUESTS_PATH,$id,function (&$row) { foreach (mc_mission_fields() as $key=>$label) if (array_key_exists($key,$_POST['mission']??[])) { $v=$_POST['mission'][$key]; if(in_array($key,['lat','start_lat'],true))$v=mc_coordinate($v,90);elseif(in_array($key,['lng','start_lng'],true))$v=mc_coordinate($v,180);else $v=mc_text($v);$row[$key]=$v; } });
    } elseif ($action === 'business_review') {
        if (isset($_POST['import_attachments'])) {
            $placeId=(int)($_POST['processed_place_id']??0);$exists=false;foreach(MapsStore::read(DB_PATH)as$place)if((int)$place['id']===$placeId)$exists=true;
            if(!$exists)throw new InvalidArgumentException('ჯერ მიუთითეთ არსებული ობიექტის ID.');
            MapsStore::edit(PLACE_REQUESTS_PATH,function(&$requests)use($id,$placeId){foreach($requests as&$request)if(($request['id']??'')===$id&&($request['created_by']??'')==='business_page'){
                $mapping=['venue_photo'=>'place','evidence_wheelchair'=>'entrance','evidence_ramp'=>'entrance','evidence_seating'=>'interior','evidence_toilet'=>'restroom','evidence_parking'=>'parking'];
                foreach (($request['attachments'] ?? []) as $field => $file) {
                    $base = preg_replace('/_[bc]$/', '', $field);
                    if (!isset($mapping[$base]) || !empty($request['imported_photos'][$field])) continue;
                    $filename = (string)($file['filename'] ?? '');
                    if (basename($filename) !== $filename || strpos($filename, $id . '_') !== 0) throw new RuntimeException('ფოტოს ბმული არასწორია.');
                    $directory = dirname(__DIR__, 2) . '/business-request-uploads';
                    $path = $directory . '/' . $filename;
                    $temporary = ($file['storage'] ?? '') === 'r2-private';
                    if ($temporary) {
                        if (!is_dir($directory) && !mkdir($directory, 0750, true)) throw new RuntimeException('Photo directory unavailable.');
                        $bytes = imv_image_storage_request('GET', 'business/' . $filename, '', true);
                        if (file_put_contents($path, $bytes, LOCK_EX) === false) throw new RuntimeException('Photo unavailable.');
                    }
                    try {
                        $record = place_photo_save_upload(['tmp_name'=>$path, 'name'=>$file['original_name']??$filename, 'size'=>is_file($path)?filesize($path):0, 'error'=>UPLOAD_ERR_OK], $placeId, $mapping[$base], 'admin', true, true);
                        $request['imported_photos'][$field] = $record['id'];
                    } finally { if ($temporary) @unlink($path); }
                }
                $request['processed_place_id']=$placeId;return;
            }throw new RuntimeException('განაცხადი ვერ მოიძებნა.');});
        }
        MapsStore::edit(PLACE_REQUESTS_PATH,function (&$requests) use($id) { mc_business_review($requests,$id,(string)($_POST['review_status']??''),(int)($_POST['processed_place_id']??0)); }); $place_requests=MapsStore::read(PLACE_REQUESTS_PATH);
    } elseif ($action === 'photo_metadata') {
        $category=(string)($_POST['photo_category']??''); if (!in_array($category,place_photo_categories(),true)) throw new InvalidArgumentException('ფოტოს კატეგორია არასწორია.');
        $order=(int)($_POST['photo_order']??0); $cover=isset($_POST['photo_cover']);
        place_photo_update(function (&$records) use($id,$category,$order,$cover) { $placeId=null; foreach ($records as &$record) if (($record['id']??'')===$id) { if (($record['status']??'')!=='approved') throw new InvalidArgumentException('ფოტო ჯერ დაამტკიცეთ.'); $placeId=(int)$record['place_id']; $record['category']=$category; $record['sort_order']=$order; $record['is_cover']=$cover; } unset($record); if ($placeId===null) throw new RuntimeException('ფოტო ვერ მოიძებნა.'); if ($cover) foreach ($records as &$record) if ((int)$record['place_id']===$placeId&&$record['id']!==$id) $record['is_cover']=false; });
    } elseif ($action === 'place_review') {
        $place=filter_var($_POST['place_id']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
        $user=$_POST['review_user']??null;
        if ($place===false || !maps_security_mission_id($user)) throw new InvalidArgumentException('შეფასების მონაცემები არასწორია.');
        require_once dirname(__DIR__).'/place-review-service.php';
        $categoryQuery=manager_db()->prepare('SELECT category FROM places WHERE id=?');$categoryQuery->execute([$place]);$reviewCategory=$categoryQuery->fetchColumn();if($reviewCategory===false)throw new InvalidArgumentException('ობიექტი ვერ მოიძებნა.');
        $next=null;
        if (!isset($_POST['remove_review'])) {
            $choices=[];
            foreach(['ramp','toilet','space','staff','parking'] as $key){
                $value=$_POST['rating'][$key]??'unknown';
                $choices[$key]=$value==='unknown'?null:(filter_var($value,FILTER_VALIDATE_INT)!==false?(int)$value:'invalid');
            }
            $next=imv_place_review_choices($choices,(string)$reviewCategory);
        }
        try { imv_place_review_save(manager_db(),$place,$user,$next,true); }
        catch (DomainException $error) { throw new InvalidArgumentException('შეფასება ან მომხმარებელი ვერ მოიძებნა.'); }
    } elseif ($action === 'chat') {
        $body=mc_text($_POST['chat_body']??'',2000);
        MapsStore::edit(CHATS_PATH,function (&$rows) use($id,$body) { $found=false; foreach ($rows as $index=>&$row) if ((string)($row['id']??'')===$id) { $found=true; if (isset($_POST['remove_message'])) unset($rows[$index]); else { $key=array_key_exists('message',$row)?'message':(array_key_exists('text',$row)?'text':'body'); $row[$key]=$body; } } if (!$found) throw new RuntimeException('შეტყობინება ვერ მოიძებნა.'); $rows=array_values($rows); });
    } elseif ($action === 'project') {
        $db=manager_db(); $ownerId=(string)($_POST['project']['owner_id']??''); $owner=null; foreach ($users as $u) if ((string)$u['id']===$ownerId) $owner=$u;
        if (!$owner) throw new InvalidArgumentException('აირჩიეთ პროექტის ავტორი.');
        $p=$_POST['project']??[]; $title=mc_text($p['title']??'',140); if ($title==='') throw new InvalidArgumentException('სათაური აუცილებელია.');
        $status=(string)($p['status']??'open'); if (!in_array($status,['open','completed'],true)) throw new InvalidArgumentException('სტატუსი არასწორია.');
        $roles=array_values(array_filter(array_map('trim',explode(',',(string)($p['roles']??''))))); $date=(string)($p['starts_on']??''); if ($date!==''&&!preg_match('/^\d{4}-\d{2}-\d{2}$/',$date)) throw new InvalidArgumentException('თარიღი არასწორია.');
        $values=[$ownerId,(string)($owner['full_name']??$owner['username']??''),$title,mc_text($p['summary']??'',20000),mc_text($p['city']??'',100),mc_text($p['venue']??'',180),mc_coordinate($p['lat']??'',90),mc_coordinate($p['lng']??'',180),$date?:null,json_encode($roles,JSON_UNESCAPED_UNICODE),$status,mc_text($p['result_text']??'',20000),mc_url(mc_text($p['photo_path']??'',255))];
        $isNew=$id===''; if ($isNew) $id=bin2hex(random_bytes(12));
        $check=$db->prepare('SELECT id FROM community_projects WHERE id=?');$check->execute([$id]);if(!$isNew&&!$check->fetchColumn())throw new RuntimeException('პროექტი ვერ მოიძებნა.');
        if(isset($_FILES['project_photo'])&&($_FILES['project_photo']['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_NO_FILE)$values[12]=mc_project_photo($_FILES['project_photo'],$id);
        if ($isNew) { $sql='INSERT INTO community_projects (owner_id,owner_name,title,summary,city,venue,lat,lng,starts_on,roles_json,status,result_text,photo_path,id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'; }
        else { $check=$db->prepare('SELECT id FROM community_projects WHERE id=?'); $check->execute([$id]); if (!$check->fetchColumn()) throw new RuntimeException('პროექტი ვერ მოიძებნა.'); $sql='UPDATE community_projects SET owner_id=?,owner_name=?,title=?,summary=?,city=?,venue=?,lat=?,lng=?,starts_on=?,roles_json=?,status=?,result_text=?,photo_path=? WHERE id=?'; }
        $values[]=$id; $db->prepare($sql)->execute($values);
    } elseif ($action === 'project_delete') {
        $db=manager_db();$db->beginTransaction();try{foreach(['community_project_members','community_project_messages','community_project_updates','community_project_events']as$table)$db->prepare("DELETE FROM $table WHERE project_id=?")->execute([$id]);$db->prepare('DELETE FROM community_projects WHERE id=?')->execute([$id]);$db->commit();}catch(Throwable$e){if($db->inTransaction())$db->rollBack();throw $e;}
    } elseif ($action === 'project_member') {
        $status=(string)($_POST['member_status']??'pending'); if (!in_array($status,['pending','approved','rejected'],true)) throw new InvalidArgumentException('სტატუსი არასწორია.');
        $uid=(string)($_POST['member_user']??''); $user=null; foreach ($users as $u) if ((string)$u['id']===$uid) $user=$u; if (!$user) throw new InvalidArgumentException('მომხმარებელი ვერ მოიძებნა.');
        $db=manager_db(); $s=$db->prepare('SELECT id FROM community_projects WHERE id=?'); $s->execute([$id]); if (!$s->fetchColumn()) throw new RuntimeException('პროექტი ვერ მოიძებნა.');
        $db->prepare('INSERT INTO community_project_members (project_id,user_id,display_name,role_label,status) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE display_name=VALUES(display_name),role_label=VALUES(role_label),status=VALUES(status)')->execute([$id,$uid,(string)($user['full_name']??$user['username']??''),mc_text($_POST['member_role']??'',100),$status]);
    } elseif ($action === 'project_update' || $action === 'project_message') {
        $db=manager_db(); $pid=(string)($_POST['project_id']??''); $body=mc_text($_POST['item_body']??'', $action==='project_message'?2000:20000); $table=$action==='project_message'?'community_project_messages':'community_project_updates';
        if ($id!=='') { if (isset($_POST['remove_item'])) $db->prepare("DELETE FROM $table WHERE id=? AND project_id=?")->execute([(int)$id,$pid]); elseif ($action==='project_message') $db->prepare("UPDATE $table SET body=? WHERE id=? AND project_id=?")->execute([$body,(int)$id,$pid]); else $db->prepare("UPDATE $table SET title=?,body=? WHERE id=? AND project_id=?")->execute([mc_text($_POST['item_title']??'',140),$body,(int)$id,$pid]); }
        elseif ($action==='project_update') { $s=$db->prepare('SELECT owner_id,owner_name FROM community_projects WHERE id=?'); $s->execute([$pid]); $p=$s->fetch(PDO::FETCH_ASSOC); if (!$p) throw new RuntimeException('პროექტი ვერ მოიძებნა.'); $db->prepare('INSERT INTO community_project_updates (project_id,author_id,author_name,title,body) VALUES (?,?,?,?,?)')->execute([$pid,$p['owner_id'],$p['owner_name'],mc_text($_POST['item_title']??'',140),$body]); }
    } else throw new InvalidArgumentException('მოქმედება არასწორია.');
    $users=MapsStore::read(USERS_PATH);$volunteer_requests=MapsStore::read(REQUESTS_PATH);$places=MapsStore::read(DB_PATH);
    $message='ცვლილება შენახულია.'; $msg_type='success';
 } catch (Throwable $error) { $message=$error instanceof InvalidArgumentException||$error instanceof DomainException ? $error->getMessage() : 'შენახვა ვერ შესრულდა.'; $msg_type='error'; error_log('Manager controls: '.$error->getMessage()); }
}
