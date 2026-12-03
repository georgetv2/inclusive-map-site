<?php
declare(strict_types=1);
// Administration announcements use recipient snapshots, independently of mission chats.
function ac_schema(PDO $db): void {
    static $ready=false;if($ready)return;
    try{$db->query('SELECT id FROM admin_chat_messages LIMIT 0');$db->query('SELECT message_id FROM admin_chat_deliveries LIMIT 0');}
    catch(PDOException $e){if(($e->errorInfo[1]??0)!==1146)throw $e;
        $db->exec("CREATE TABLE IF NOT EXISTS admin_chat_messages (id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, dedupe_key VARCHAR(191) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, body_ge TEXT NOT NULL, body_en TEXT NOT NULL, image_url VARCHAR(255) NOT NULL DEFAULT '', action_key VARCHAR(32) NOT NULL DEFAULT '', audience VARCHAR(32) NOT NULL, actor VARCHAR(128) NOT NULL, created_at BIGINT NOT NULL, PRIMARY KEY(id), UNIQUE KEY(dedupe_key)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        $db->exec("CREATE TABLE IF NOT EXISTS admin_chat_deliveries (message_id BIGINT UNSIGNED NOT NULL,user_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,PRIMARY KEY(message_id,user_id),KEY user_messages(user_id,message_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    }$ready=true;
}
function ac_target(string $audience,string $user=''): array {
    $where="role IN ('requester','volunteer')";$args=[];
    if($audience==='user'){if($user==='')throw new InvalidArgumentException('აირჩიე მომხმარებელი.');$where='id=?';$args=[$user];}
    elseif($audience==='volunteer')$where="(role='volunteer' OR (role='requester' AND JSON_EXTRACT(payload,'$.is_volunteer')=true))";
    elseif($audience==='requester')$where="role='requester'";
    elseif($audience!=='all')throw new InvalidArgumentException('არასწორი აუდიტორია.');
    return [$where,$args];
}
function ac_image_url(string $path): string {
    if (preg_match('~\A/uploads/admin-chat/([a-f0-9]{32}\.(?:jpg|png|webp|gif))\z~', $path, $match)) {
        return '/private-image.php?file=admin_' . $match[1];
    }
    return preg_match('~\A/private-image\.php\?file=admin_[a-f0-9]{32}\.(?:jpg|png|webp|gif)\z~', $path)
        ? $path : '';
}

function ac_send(PDO $db,string $dedupe,string $ge,string $en,string $image,string $action,string $audience,string $actor,string $user='',?int $now=null): array {
    ac_schema($db);if(mb_strlen($ge)>5000||mb_strlen($en)>5000||($ge===''&&$en===''&&$image===''))throw new InvalidArgumentException('მიუთითე ტექსტი ან ფოტო (მაქს. 5000 სიმბოლო).');
    if ($image !== '') {
        require_once __DIR__.'/image-storage.php';
        $safeImage = ac_image_url($image);
        $name = substr($image, strlen('/private-image.php?file='));
        $metadata = $safeImage !== '' && $image === $safeImage ? imv_private_image_metadata($name) : null;
        if (($metadata['kind'] ?? '') !== 'admin-chat'
            || ($metadata['key'] ?? '') !== 'uploads/admin-chat/' . substr($name, 6)) {
            throw new InvalidArgumentException('არასწორი ფოტო.');
        }
    }
    if(!in_array($action,['','training','features'],true))throw new InvalidArgumentException('არასწორი ბმული.');
    [$where,$args]=ac_target($audience,$user);$db->beginTransaction();
    try{$q=$db->prepare('SELECT id FROM admin_chat_messages WHERE dedupe_key=?');$q->execute([$dedupe]);$id=$q->fetchColumn();
        if(!$id){$q=$db->prepare('INSERT IGNORE INTO admin_chat_messages(dedupe_key,body_ge,body_en,image_url,action_key,audience,actor,created_at) VALUES(?,?,?,?,?,?,?,?)');$q->execute([$dedupe,$ge,$en,$image,$action,$audience,$actor,$now??time()]);$new=$q->rowCount()>0;$q=$db->prepare('SELECT id FROM admin_chat_messages WHERE dedupe_key=?');$q->execute([$dedupe]);$id=$q->fetchColumn();if($new){$q=$db->prepare('INSERT INTO admin_chat_deliveries(message_id,user_id) SELECT ?,id FROM users WHERE '.$where);$q->execute(array_merge([$id],$args));if(!$q->rowCount())throw new InvalidArgumentException('მიმღები ვერ მოიძებნა.');}}
        $q=$db->prepare('SELECT COUNT(*) FROM admin_chat_deliveries WHERE message_id=?');$q->execute([$id]);$count=(int)$q->fetchColumn();$db->commit();return ['id'=>(int)$id,'recipients'=>$count];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
}
function ac_onboard(PDO $db,string $user,?int $now=null): void {
    ac_schema($db);$now=$now??time();$q=$db->prepare('SELECT payload FROM users WHERE id=?');$q->execute([$user]);$u=json_decode((string)$q->fetchColumn(),true);if(!$u)return;
    $q=$db->prepare('SELECT dedupe_key,created_at FROM admin_chat_messages WHERE dedupe_key IN (?,?,?)');$q->execute(['welcome:'.$user,'training:'.$user,'features:'.$user]);$existing=$q->fetchAll(PDO::FETCH_KEY_PAIR);
    if(!isset($existing['welcome:'.$user])){$welcome=ac_send($db,'welcome:'.$user,'კეთილი იყოს შენი მობრძანება Inclusive Map-ზე! აქ შეგიძლია მოძებნო ხელმისაწვდომი ადგილები, დაგეგმო გზა და დაუკავშირდე ადამიანებს. ამ მიმაგრებულ ჩატში ადმინისტრაციის სიახლეებსა და სასარგებლო რჩევებს მიიღებ.','Welcome to Inclusive Map! Find accessible places, plan your journey and connect with people. This pinned conversation brings you announcements and useful tips from our team.','','','user','system',$user,$now);$existing['welcome:'.$user]=$now;}
    if((($u['role']??'')==='volunteer'||!empty($u['is_volunteer']))&&!isset($existing['training:'.$user])){require_once __DIR__.'/app/Support/VolunteerTraining.php';if(!MapsVolunteerTraining::progress($u)['completed'])ac_send($db,'training:'.$user,'მეგზურად ჩასართავად გაიარე 6 გაკვეთილი და მათი ტესტები, შემდეგ ნებისმიერი 1 პრაქტიკული მისია — სულ 7 სავალდებულო ეტაპი. დასრულების შემდეგ შეძლებ დახმარების შეთავაზებას. დანარჩენი 4 პრაქტიკული მისია არჩევითია. პროგრესი ინახება და მოგვიანებითაც შეგიძლია გააგრძელო.','To offer help as a companion, complete 6 lessons and their tests, followed by any 1 practical mission — 7 required stages in total. The other 4 practical missions are optional. Your progress is saved, so you can continue later.','','training','user','system',$user,$now);}
    if($now>=(int)$existing['welcome:'.$user]+300&&!isset($existing['features:'.$user]))ac_send($db,'features:'.$user,'გაიცანი რუკა: მოძებნე და გაფილტრე ობიექტები; დეტალებში ნახე ხელმისაწვდომობა, ფოტოები და შეფასებები; დაგეგმე მარშრუტი ფეხით ან საზოგადოებრივი ტრანსპორტით. მეგზურის მოთხოვნაში შეგიძლია დაამატო რამდენიმე ადგილი და მეგობარი. ჩატში შეათანხმე დეტალები, დასრულებული მისია კი შეაფასე. ობიექტები შეინახე, რომ შემდეგ მარტივად იპოვო.','Explore the map: search and filter places; check accessibility details, photos and reviews; plan walking or public transport routes. Add multiple stops and a friend to a companion request. Arrange details in chat and review a completed mission. Save places to find them easily later.','','features','user','system',$user,$now);
}
function ac_message(array $row,string $lang='ge'): array {
    // Refresh the original automated course notice without resending it or changing read receipts.
    if(($row['action_key']??'')==='training'){
        if(($row['body_ge']??'')==="მეგზურობის დაწყებამდე გაიარე მოხალისის სავალდებულო მოკლე კურსი: 6 გაკვეთილი და პრაქტიკული კითხვები. პროგრესი ინახება და მოგვიანებითაც შეგიძლია გააგრძელო. კურსის დასრულების შემდეგ შეძლებ დახმარების შეთავაზებას.")$row['body_ge']="მეგზურად ჩასართავად გაიარე 6 გაკვეთილი და მათი ტესტები, შემდეგ ნებისმიერი 1 პრაქტიკული მისია — სულ 7 სავალდებულო ეტაპი. დასრულების შემდეგ შეძლებ დახმარების შეთავაზებას. დანარჩენი 4 პრაქტიკული მისია არჩევითია. პროგრესი ინახება და მოგვიანებითაც შეგიძლია გააგრძელო.";
        if(($row['body_en']??'')==="Before offering assistance, complete the required volunteer course: 6 lessons with practical questions. Your progress is saved, so you can return later. Complete the course to start offering help.")$row['body_en']="To offer help as a companion, complete 6 lessons and their tests, followed by any 1 practical mission — 7 required stages in total. The other 4 practical missions are optional. Your progress is saved, so you can continue later.";
    }
    $en=$lang==='en';$body=$en?($row['body_en']?:$row['body_ge']):($row['body_ge']?:$row['body_en']);
    return ['id'=>'admin:'.str_pad((string)$row['id'],20,'0',STR_PAD_LEFT),'request_id'=>'administration','sender_id'=>'__administration__','sender_name'=>$en?'Inclusive Map team':'Inclusive Map ადმინისტრაცია','kind'=>'admin_announcement','message'=>$body,'message_ge'=>$row['body_ge'],'message_en'=>$row['body_en'],'image_url'=>ac_image_url($row['image_url']),'action_key'=>$row['action_key'],'timestamp'=>(int)$row['created_at']];
}
function ac_messages(PDO $db,string $user,string $lang='ge'): array {
    ac_onboard($db,$user);$q=$db->prepare('SELECT m.* FROM admin_chat_deliveries d JOIN admin_chat_messages m ON m.id=d.message_id WHERE d.user_id=? ORDER BY m.id');$q->execute([$user]);return array_map(static function($r)use($lang){return ac_message($r,$lang);},$q->fetchAll(PDO::FETCH_ASSOC));
}
function ac_chat(PDO $db,string $user): array {
    ac_onboard($db,$user);$q=$db->prepare('SELECT m.* FROM admin_chat_deliveries d JOIN admin_chat_messages m ON m.id=d.message_id WHERE d.user_id=? ORDER BY m.id DESC LIMIT 1');$q->execute([$user]);$row=$q->fetch(PDO::FETCH_ASSOC);$read='';try{$q=$db->prepare("SELECT message_id FROM chat_read_receipts WHERE user_id=? AND request_id='administration'");$q->execute([$user]);$read=(string)$q->fetchColumn();}catch(PDOException $e){if(($e->errorInfo[1]??0)!==1146)throw $e;}
    return ['id'=>'administration','is_admin_chat'=>true,'pinned'=>true,'requester_id'=>$user,'volunteer_id'=>'__administration__','status'=>'accepted','user_name'=>'','volunteer_name'=>'Inclusive Map','place_title'=>'','timestamp'=>$row?(int)$row['created_at']:0,'last_message'=>$row?ac_message($row):null,'last_read_message_id'=>$read,'chat_hidden'=>false];
}
function ac_can_read(PDO $db,string $user,string $message): bool {
    if(!preg_match('/^admin:([0-9]{20})$/D',$message,$m))return false;ac_schema($db);$q=$db->prepare('SELECT 1 FROM admin_chat_deliveries WHERE user_id=? AND message_id=?');$q->execute([$user,ltrim($m[1],'0')]);return (bool)$q->fetchColumn();
}
