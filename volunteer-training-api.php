<?php
require_once __DIR__.'/session_helper.php';
require_once __DIR__.'/app/Support/VolunteerTraining.php';
require_once __DIR__.'/app/Support/VolunteerPractice.php';
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: private, no-store');header('X-Content-Type-Options: nosniff');
function vt_reply(array $data,int $status=200){http_response_code($status);echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);exit;}
if(empty($_SESSION['user_id']))vt_reply(['ok'=>false,'error'=>'ავტორიზაცია აუცილებელია. / Please sign in.'],401);
try {
    $user=MapsVolunteerTraining::user((string)$_SESSION['user_id']);
    if(($user['role']??'')!=='volunteer')vt_reply(['ok'=>false,'error'=>'კურსი განკუთვნილია მოხალისის ანგარიშისთვის. / A volunteer account is required.'],403);
    if(empty($_SESSION['volunteer_training_csrf']))$_SESSION['volunteer_training_csrf']=bin2hex(random_bytes(24));
    $lessons=require __DIR__.'/app/Support/volunteer-training-content.php';
    if($_SERVER['REQUEST_METHOD']==='GET'){
        if(isset($_GET['summary']))vt_reply(['ok'=>true,'progress'=>MapsVolunteerTraining::progress($user)]);
        $audioIndexFile=__DIR__.'/audio/volunteer-course/manifest.json';
        $audioIndex=is_file($audioIndexFile)?(json_decode((string)file_get_contents($audioIndexFile),true)?:[]):[];
        if(!is_array($audioIndex))$audioIndex=[];
        $note=['ka'=>'ეს არის საბაზისო ორიენტაცია. ადამიანს ჰკითხე, როგორ ურჩევნია დახმარება. ფიზიკური გადაყვანისთვის ან სამედიცინო მოქმედებისთვის საჭიროა შესაბამისი პრაქტიკული მომზადება.','en'=>'This is a basic orientation. Ask the person how they prefer assistance. Physical transfers or medical interventions require appropriate practical training.'];
        foreach($lessons as &$lesson){
            foreach($lesson['questions'] as &$question)unset($question['correct'],$question['explanation']);unset($question);
            $lesson['note']=$note;$lesson['audio']=[];
            foreach(['ka','en'] as $lang){
                $text=implode("\n\n",array_merge([$lesson['title'][$lang]],array_column($lesson['paragraphs'],$lang),[$note[$lang]]));
                $hash=hash('sha256',$text);$saved=$audioIndex[$lesson['id'].':'.$lang]??[];
                $url='/audio/volunteer-course/'.$lesson['id'].'-'.$lang.'-'.substr($hash,0,16).'.mp3';
                if(is_array($saved)&&($saved['hash']??'')===$hash&&($saved['url']??'')===$url&&is_file(__DIR__.$url))$lesson['audio'][$lang]=$url;
            }
        }unset($lesson);
        vt_reply(['ok'=>true,'lessons'=>$lessons,'progress'=>MapsVolunteerTraining::progress($user),'practical'=>['version'=>MapsVolunteerTraining::PRACTICAL_VERSION,'missions'=>MapsVolunteerPractice::catalogue(),'run'=>MapsVolunteerPractice::current($user)],'csrf'=>$_SESSION['volunteer_training_csrf']]);
    }
    if($_SERVER['REQUEST_METHOD']!=='POST'){header('Allow: GET, POST');vt_reply(['ok'=>false,'error'=>'Method not allowed'],405);}
    $origin=parse_url($_SERVER['HTTP_ORIGIN']??'',PHP_URL_HOST);
    if($origin&&strtolower($origin)!==strtolower(explode(':',$_SERVER['HTTP_HOST']??'')[0]))vt_reply(['ok'=>false,'error'=>'Forbidden origin'],403);
    if((int)($_SERVER['CONTENT_LENGTH']??0)>8192)vt_reply(['ok'=>false,'error'=>'Request too large'],413);
    $input=json_decode(file_get_contents('php://input',false,null,0,8193),true);
    if(!is_array($input)||!is_string($input['csrf']??null)||!hash_equals($_SESSION['volunteer_training_csrf'],$input['csrf']))vt_reply(['ok'=>false,'error'=>'განაახლე გვერდი და სცადე ხელახლა. / Refresh and try again.'],403);
    if(($input['version']??'')!==MapsVolunteerTraining::VERSION)vt_reply(['ok'=>false,'error'=>'კურსი განახლდა. განაახლე გვერდი. / The course changed; refresh.'],409);
    if(in_array($input['action']??'', ['practice_start','practice_choose'],true)){
        if(($input['practical_version']??'')!==MapsVolunteerTraining::PRACTICAL_VERSION)vt_reply(['ok'=>false,'error'=>'მისიები განახლდა. განაახლე გვერდი. / Missions changed; refresh.'],409);
        if(!is_string($input['mission']??null))vt_reply(['ok'=>false,'error'=>'Choose a mission'],422);
        if($input['action']==='practice_start')vt_reply(['ok'=>true,'run'=>MapsVolunteerPractice::start($user,$input['mission'],($input['restart']??false)===true),'progress'=>MapsVolunteerTraining::progress($user)]);
        if(!is_string($input['turn']??null))vt_reply(['ok'=>false,'error'=>'Reload the mission'],422);
        vt_reply(['ok'=>true]+MapsVolunteerPractice::choose($user,$input['mission'],$input['turn'],$input['choice']??null));
    }
    $selected=null;foreach($lessons as $lesson)if($lesson['id']===($input['lesson']??'')){$selected=$lesson;break;}
    if(!$selected||!is_array($input['answers']??null)||count($input['answers'])!==count($selected['questions']))vt_reply(['ok'=>false,'error'=>'უპასუხე ორივე კითხვას. / Answer both questions.'],422);
    $result=MapsVolunteerTraining::grade($selected,$input['answers']);
    $result['progress']=$result['passed']?MapsVolunteerTraining::completeLesson((string)$user['id'],$selected['id']):MapsVolunteerTraining::progress($user);
    vt_reply(['ok'=>true]+$result);
}catch(DomainException $error){vt_reply(['ok'=>false,'error'=>$error->getMessage()],422);
}catch(Throwable $error){error_log('Volunteer course request failed');vt_reply(['ok'=>false,'error'=>'კურსი ვერ ჩაიტვირთა. სცადე ხელახლა. / Please try again.'],503);}
