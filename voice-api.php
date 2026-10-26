<?php
declare(strict_types=1);
require_once __DIR__.'/session_helper.php';
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
function imv_voice_reply(array $data, int $status=200): void {
    http_response_code($status); header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
$configFile=dirname(__DIR__).'/.inclusive_map_elevenlabs.php';
$config=is_file($configFile)?require $configFile:[];
$key=(string)($config['api_key']??getenv('ELEVENLABS_API_KEY')?:'');
if(empty($_SESSION['voice_csrf'])) $_SESSION['voice_csrf']=bin2hex(random_bytes(24));
if($_SERVER['REQUEST_METHOD']==='GET') imv_voice_reply(['ok'=>true,'configured'=>$key!=='','csrf'=>$_SESSION['voice_csrf']]);
if($_SERVER['REQUEST_METHOD']!=='POST') imv_voice_reply(['error'=>'method'],405);
$origin=(string)($_SERVER['HTTP_ORIGIN']??'');
if($origin==='' || parse_url($origin,PHP_URL_HOST)!==explode(':',$_SERVER['HTTP_HOST']??'')[0]) imv_voice_reply(['error'=>'origin'],403);
if((int)($_SERVER['CONTENT_LENGTH']??0)>6*1024*1024) imv_voice_reply(['error'=>'ჩანაწერი ძალიან დიდია.'],413);
$input=strpos($_SERVER['CONTENT_TYPE']??'','application/json')!==false?json_decode(file_get_contents('php://input'),true):$_POST;
if(!is_array($input)||!is_string($input['csrf']??null)||!hash_equals($_SESSION['voice_csrf'],$input['csrf'])) imv_voice_reply(['error'=>'განაახლეთ გვერდი და სცადეთ ხელახლა.'],403);
if($key==='') imv_voice_reply(['error'=>'ხმოვანი სერვისი ჯერ არ არის ჩართული.'],503);
$action=is_string($input['action']??null)?$input['action']:'';
if(!in_array($action,['speak','transcribe'],true)) imv_voice_reply(['error'=>'action'],400);
$lang=($input['lang']??'ka')==='en'?'en':'ka';
$cacheFile=''; $payload=[];
if($action==='speak') {
    $text=''; $id=(int)($input['place_id']??0);
    if($id>0) {
        require_once __DIR__.'/app/Data/MapsStore.php';
        foreach(MapsStore::read(__DIR__.'/osm_places.json') as $place) {
            if((int)($place['id']??0)!==$id) continue;
            $text=(string)($place[$lang==='en'?'titleEN':'titleGE']??'').'. '.(string)($place[$lang==='en'?'addressEN':'addressGE']??'').'. ';
            $labels=$lang==='en'?['wheelchair'=>'Wheelchair access','toilet'=>'Accessible toilet','parking'=>'Parking','ramp'=>'Ramp','elevator'=>'Elevator','hearing'=>'Hearing support','sight'=>'Vision support']:['wheelchair'=>'ეტლით მისადგომობა','toilet'=>'ადაპტირებული საპირფარეშო','parking'=>'პარკინგი','ramp'=>'პანდუსი','elevator'=>'ლიფტი','hearing'=>'სმენის მხარდაჭერა','sight'=>'მხედველობის მხარდაჭერა'];
            $features=$place['features']??[]; $known=[];
            foreach($features as $feature=>$value) { $name=is_int($feature)?(string)$value:(string)$feature; if(isset($labels[$name])&&$value) $known[]=$labels[$name]; }
            $text.=($lang==='en'?'Recorded features: ':'მითითებული მახასიათებლები: ').($known?implode(', ',$known):($lang==='en'?'No details recorded':'დეტალები მითითებული არ არის')).'. '.($lang==='en'?'Confirm current accessibility with the venue before visiting.':'წასვლამდე გადაამოწმეთ მიმდინარე მისადგომობა ობიექტთან.'); break;
        }
        if($text==='') imv_voice_reply(['error'=>'ობიექტი ვერ მოიძებნა.'],404);
    } else {
        if(!is_string($input['text']??null)) imv_voice_reply(['error'=>'აირჩიეთ ტექსტი მოსასმენად.'],400);
        $text=trim(strip_tags($input['text']));
    }
    if($text===''||mb_strlen($text)>2500) imv_voice_reply(['error'=>'აირჩიეთ ტექსტი, მაქსიმუმ 2500 სიმბოლო.'],400);
    $voice='cjVigY5qzO86Huf0OWal'; $model='eleven_v3';
    $payload=['text'=>$text,'model_id'=>$model,'language_code'=>$lang];
    $url='https://api.elevenlabs.io/v1/text-to-speech/'.$voice.'?output_format=mp3_44100_128';
    if($id>0 || !empty($input['cache_text'])) $cacheFile=dirname(__DIR__).'/.inclusive_map_voice/'.hash('sha256',$text.$voice.$model.($id>0?'':$lang)).'.mp3';
} else {
    $file=$_FILES['audio']??[];
    if(($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK||!is_uploaded_file($file['tmp_name']??'')||($file['size']??0)>5*1024*1024||($file['size']??0)<100) imv_voice_reply(['error'=>'ვერ მივიღეთ აუდიო ჩანაწერი.'],400);
    $mime=(new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $extensions=['audio/webm'=>'webm','video/webm'=>'webm','audio/ogg'=>'ogg','video/mp4'=>'mp4','audio/mp4'=>'mp4','audio/x-m4a'=>'m4a','audio/wav'=>'wav','audio/x-wav'=>'wav','audio/mpeg'=>'mp3'];
    if(!isset($extensions[$mime])) imv_voice_reply(['error'=>'აუდიოს ფორმატი არ არის მხარდაჭერილი.'],415);
    $payload=['file'=>new CURLFile($file['tmp_name'],$mime,'recording.'.$extensions[$mime]),'model_id'=>'scribe_v2','language_code'=>$lang==='en'?'eng':'kat','tag_audio_events'=>'false'];
    $url='https://api.elevenlabs.io/v1/speech-to-text';
}
if($cacheFile!==''&&is_file($cacheFile)) {session_write_close();header('Content-Type: audio/mpeg');readfile($cacheFile);exit;}
$now=time(); $times=array_filter($_SESSION['voice_calls']??[],static function($time)use($now){return $time>$now-60;});
// Guided filling alternates spoken questions and transcribed answers in one session.
if(count($times)>=30) imv_voice_reply(['error'=>'ცოტა ხანში სცადეთ ხელახლა.'],429);
$times[]=$now; $_SESSION['voice_calls']=$times;
session_write_close();
if($cacheFile!==''&&is_file($cacheFile)) {header('Content-Type: audio/mpeg');readfile($cacheFile);exit;}
$privateDir=dirname(__DIR__).'/.inclusive_map_voice';
if(!is_dir($privateDir)&&!@mkdir($privateDir,0700,true)) imv_voice_reply(['error'=>'ხმოვანი სერვისი დროებით მიუწვდომელია.'],503);
// A server-wide ceiling also bounds anonymous requests across different sessions.
require_once __DIR__.'/voice-usage-store.php';
try{$slot=imv_voice_use_daily_slot();}
catch(Throwable $e){error_log('Voice usage: '.$e->getMessage());imv_voice_reply(['error'=>'ხმოვანი სერვისი დროებით მიუწვდომელია.'],503);}
if(!$slot)imv_voice_reply(['error'=>'ხმოვანი სერვისის დღიური ლიმიტი ამოიწურა.'],429);
$headers=['xi-api-key: '.$key]; if($action==='speak') $headers[]='Content-Type: application/json';
$ch=curl_init($url);
curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>$action==='speak'?json_encode($payload,JSON_UNESCAPED_UNICODE):$payload,CURLOPT_HTTPHEADER=>$headers,CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>10,CURLOPT_TIMEOUT=>50]);
$out=curl_exec($ch);$status=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);$type=(string)curl_getinfo($ch,CURLINFO_CONTENT_TYPE);curl_close($ch);
if($out===false||$status<200||$status>=300) imv_voice_reply(['error'=>$status===401||$status===403?'ხმოვან სერვისზე წვდომა არ არის ჩართული.':'ხმოვანი სერვისი დროებით მიუწვდომელია.'],502);
if($action==='transcribe') { $data=json_decode($out,true); if(!is_string($data['text']??null)) imv_voice_reply(['error'=>'ტექსტი ვერ ამოვიცანით.'],502); imv_voice_reply(['ok'=>true,'text'=>mb_substr($data['text'],0,2500)]); }
if(strpos($type,'audio/')!==0||strlen($out)<100) imv_voice_reply(['error'=>'აუდიო ვერ მივიღეთ.'],502);
if($cacheFile!=='') file_put_contents($cacheFile,$out,LOCK_EX);
header('Content-Type: audio/mpeg');echo $out;
