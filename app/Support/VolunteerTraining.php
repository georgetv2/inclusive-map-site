<?php
require_once dirname(__DIR__) . '/Database/Connection.php';
final class MapsVolunteerTraining {
    const VERSION = '20261015.1';
    const PRACTICAL_VERSION = '20261023.1';
    public static function overall(array $lessons,array $missions): array {
        $done=min(6,count($lessons))+min(1,count($missions));
        return ['done'=>$done,'total'=>7,'percent'=>(int)round($done/7*100)];
    }
    public static function progress(array $user): array {
        $saved = $user['volunteer_training'] ?? [];
        $lessons = require __DIR__ . '/volunteer-training-content.php';
        $done = [];
        if (($saved['version'] ?? '') === self::VERSION) {
            foreach ($lessons as $lesson) if (!empty($saved['lessons'][$lesson['id']])) $done[$lesson['id']] = $saved['lessons'][$lesson['id']];
        }
        $missions=[];
        if(($saved['practical']['version']??'')===self::PRACTICAL_VERSION){
            $all=require __DIR__.'/volunteer-practice-content.php';
            foreach($all as $mission)if(!empty($saved['practical']['missions'][$mission['id']]['completed_at']))$missions[$mission['id']]=$saved['practical']['missions'][$mission['id']];
        }
        $theory=count($done)===count($lessons);
        $practical=['version'=>self::PRACTICAL_VERSION,'missions'=>$missions,'total'=>5,'required'=>1,'completed'=>count($missions)>=1,'all_completed'=>count($missions)===5];
        $complete=$theory&&$practical['completed'];
        return ['version'=>self::VERSION,'lessons'=>$done,'theory_completed'=>$theory,'practical'=>$practical,'overall'=>self::overall($done,$missions),'completed'=>$complete,'completed_at'=>$complete?($saved['completed_at']??null):null,'total'=>count($lessons)];
    }
    public static function user(string $id): array {
        $q=MapsDatabaseConnection::get()->prepare('SELECT payload FROM users WHERE id=?');$q->execute([$id]);
        return json_decode((string)$q->fetchColumn(), true) ?: [];
    }
    public static function passed(string $id): bool {
        $user=self::user($id);
        return ($user['role'] ?? '')==='volunteer' && self::progress($user)['completed'];
    }
    public static function grade(array $lesson, array $answers): array {
        $results=[];$passed=true;
        foreach ($lesson['questions'] as $i=>$question) {
            $correct=isset($answers[$i]) && is_int($answers[$i]) && $answers[$i]===$question['correct'];
            $passed=$passed&&$correct;
            $results[]=['correct'=>$correct,'explanation'=>$question['explanation']];
        }
        return ['passed'=>$passed,'results'=>$results];
    }
    public static function completeLesson(string $id, string $lessonId): array {
        $db=MapsDatabaseConnection::get();$db->beginTransaction();
        try {
            $q=$db->prepare('SELECT payload FROM users WHERE id=? FOR UPDATE');$q->execute([$id]);$user=json_decode((string)$q->fetchColumn(),true)?:[];
            if(($user['role']??'')!=='volunteer')throw new RuntimeException('Volunteer account required');
            $progress=self::progress($user);$progress['lessons'][$lessonId]=gmdate('c');
            $all=require __DIR__.'/volunteer-training-content.php';
            $progress['theory_completed']=count($progress['lessons'])===count($all);
            $progress['completed']=$progress['theory_completed']&&$progress['practical']['completed'];
            $progress['overall']=self::overall($progress['lessons'],$progress['practical']['missions']);
            if($progress['completed']&&!$progress['completed_at'])$progress['completed_at']=gmdate('c');
            $q=$db->prepare("UPDATE users SET payload=JSON_SET(payload,'$.volunteer_training',JSON_EXTRACT(?, '$')) WHERE id=?");
            $q->execute([json_encode($progress,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES),$id]);$db->commit();return $progress;
        }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
    }
    public static function completePractice(string $id,string $missionId,array $result): array {
        $all=require __DIR__.'/volunteer-practice-content.php';
        if(!isset($all[$missionId]))throw new InvalidArgumentException('Unknown mission');
        $db=MapsDatabaseConnection::get();$db->beginTransaction();
        try{
            $q=$db->prepare('SELECT payload FROM users WHERE id=? FOR UPDATE');$q->execute([$id]);$user=json_decode((string)$q->fetchColumn(),true)?:[];
            $progress=self::progress($user);
            if(($user['role']??'')!=='volunteer'||!$progress['theory_completed'])throw new DomainException('Complete the lessons first');
            if(empty($progress['practical']['missions'][$missionId]))$progress['practical']['missions'][$missionId]=['completed_at'=>gmdate('c'),'decisions'=>$result['decisions'],'reconsidered'=>$result['reconsidered']];
            $progress['practical']['completed']=count($progress['practical']['missions'])>=1;
            $progress['practical']['all_completed']=count($progress['practical']['missions'])===5;
            $progress['completed']=$progress['theory_completed']&&$progress['practical']['completed'];
            $progress['overall']=self::overall($progress['lessons'],$progress['practical']['missions']);
            if($progress['completed']&&!$progress['completed_at'])$progress['completed_at']=gmdate('c');
            $q=$db->prepare("UPDATE users SET payload=JSON_SET(payload,'$.volunteer_training',JSON_EXTRACT(?, '$')) WHERE id=?");
            $q->execute([json_encode($progress,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES),$id]);$db->commit();return $progress;
        }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
    }
}
