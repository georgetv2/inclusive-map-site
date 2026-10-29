<?php
// Facebook OAuth: all provider calls and the application secret stay on the server.
require_once __DIR__.'/db_bridge.php';
require_once __DIR__.'/session_helper.php';
header('Cache-Control: no-store');
header('Referrer-Policy: no-referrer');
const IMV_FB_ID = '1489000279955097';
const IMV_FB_CALLBACK = 'https://inclusivemap.app/facebook-auth.php';
function imv_fb_config(): array {
    $path = dirname(__DIR__).'/.inclusive_map_facebook.php';
    $config = is_file($path) ? require $path : [];
    return is_array($config) ? $config : [];
}
function imv_fb_graph(string $url): ?array {
    $ch = curl_init($url);
    curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>12,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,CURLOPT_FOLLOWLOCATION=>false]);
    $body=curl_exec($ch);$status=curl_getinfo($ch,CURLINFO_HTTP_CODE);curl_close($ch);
    $result=is_string($body)?json_decode($body,true):null;
    return $status===200 && is_array($result) && empty($result['error']) ? $result : null;
}
function imv_fb_return(string $result): void { header('Location: /?facebook_auth='.rawurlencode($result), true, 303); exit; }
$config=imv_fb_config();$secret=(string)($config['app_secret']??'');
if (!preg_match('/^[a-f0-9]{32}$/i',$secret)) imv_fb_return('unavailable');
if (isset($_GET['start'])) {
    if(!empty($_SESSION['user_id'])) imv_fb_return('signed_in');
    $_SESSION['facebook_oauth']=['state'=>bin2hex(random_bytes(32)),'expires'=>time()+600];
    $params=['client_id'=>IMV_FB_ID,'redirect_uri'=>IMV_FB_CALLBACK,'state'=>$_SESSION['facebook_oauth']['state'],'response_type'=>'code','scope'=>'public_profile,email'];
    header('Location: https://www.facebook.com/v26.0/dialog/oauth?'.http_build_query($params),true,303);exit;
}
$state=$_SESSION['facebook_oauth']??null;unset($_SESSION['facebook_oauth']);
if(!is_array($state)||($state['expires']??0)<time()||!is_string($_GET['state']??null)||!hash_equals($state['state'],$_GET['state'])) imv_fb_return('invalid');
if(isset($_GET['error'])) imv_fb_return('cancelled');
$code=$_GET['code']??'';if(!is_string($code)||$code===''||strlen($code)>4096)imv_fb_return('invalid');
$token=imv_fb_graph('https://graph.facebook.com/v26.0/oauth/access_token?'.http_build_query(['client_id'=>IMV_FB_ID,'client_secret'=>$secret,'redirect_uri'=>IMV_FB_CALLBACK,'code'=>$code]));
if(empty($token['access_token'])||!is_string($token['access_token']))imv_fb_return('invalid');
$access=$token['access_token'];$proof=hash_hmac('sha256',$access,$secret);
$profile=imv_fb_graph('https://graph.facebook.com/v26.0/me?'.http_build_query(['fields'=>'id,name,email,picture.width(400).height(400)','access_token'=>$access,'appsecret_proof'=>$proof]));
$id=$profile['id']??'';$email=strtolower(trim((string)($profile['email']??'')));$name=trim((string)($profile['name']??''));
if(!is_string($id)||!preg_match('/^[0-9]{1,40}$/D',$id)||!filter_var($email,FILTER_VALIDATE_EMAIL)||$name==='')imv_fb_return('missing_email');
$picture=(string)($profile['picture']['data']['url']??'');if(!preg_match('~^https://[^/]+\.(?:fbcdn\.net|facebook\.com|fbsbx\.com)/~i',$picture))$picture='';
$users=MapsStore::readCollection('users');$found=null;foreach($users as $u){if(isset($u['facebook_id'])&&hash_equals((string)$u['facebook_id'],$id)){$found=$u;break;}}
if($found){
    // Refresh only an empty avatar; never replace a user-selected profile photo.
    if ($picture !== '' && empty($found['avatar'])) {
        try {
            $db = maps_db(); $lock = $db->prepare('SELECT GET_LOCK(?,10)'); $lock->execute(['ih_store_users']);
            if ($lock->fetchColumn()) {
                try {
                    $query = $db->prepare('SELECT payload FROM users WHERE id=?'); $query->execute([$found['id']]);
                    $current = json_decode((string)$query->fetchColumn(), true);
                    if (is_array($current) && ($current['facebook_id'] ?? '') === $id && empty($current['avatar'])) {
                        $current['avatar'] = $picture;
                        $update = $db->prepare('UPDATE users SET payload=? WHERE id=?');
                        $update->execute([json_encode($current, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $found['id']]);
                        $found = $current;
                    }
                } finally { $release = $db->prepare('SELECT RELEASE_LOCK(?)'); $release->execute(['ih_store_users']); }
            }
        } catch (Throwable $e) { error_log('Facebook avatar update failed'); }
    }
    session_regenerate_id(true);$_SESSION['auth_time']=microtime(true);
    foreach(['id'=>'user_id','username'=>'username','role'=>'role','full_name'=>'full_name','phone'=>'phone','email'=>'email','age'=>'age','avatar'=>'avatar'] as $field=>$key)$_SESSION[$key]=$found[$field]??'';
    imv_fb_return('signed_in');
}
$_SESSION['verified_facebook_registration']=['facebook_id'=>$id,'email'=>$email,'full_name'=>mb_substr($name,0,140),'picture'=>$picture,'expires'=>time()+600];
imv_fb_return('register');
