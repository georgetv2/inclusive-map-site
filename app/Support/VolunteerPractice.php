<?php
require_once __DIR__.'/VolunteerTraining.php';
final class MapsVolunteerPractice {
    public static function missions(): array { return require __DIR__.'/volunteer-practice-content.php'; }
    public static function catalogue(): array {
        $out=[];
        foreach(self::missions() as $m)$out[]=['id'=>$m['id'],'title'=>$m['title'],'location'=>$m['location'],'intro'=>$m['intro'],'alt'=>$m['alt'],'lesson'=>$m['lesson'],'image'=>'/images/volunteer-practice/'.$m['id'].'-20261023.webp','minimum'=>5,'maximum'=>6];
        return $out;
    }
    private static function ownedRun(array $user): ?array {
        $run=$_SESSION['volunteer_practice_run']??null;
        return is_array($run)&&($run['user']??'')===(string)$user['id']&&($run['version']??'')===MapsVolunteerTraining::PRACTICAL_VERSION?$run:null;
    }
    public static function current(array $user): ?array {
        $run=self::ownedRun($user);if(!$run)return null;
        $mission=self::missions()[$run['mission']]??null;if(!$mission)return null;
        $node=$mission['nodes'][$run['node']]??null;
        $base=['mission'=>$run['mission'],'turn'=>$run['turn'],'finished'=>$run['node']==='done','decisions'=>count($run['history']),'reconsidered'=>$run['reconsidered']];
        if(!$node)return $base+['skills'=>array_values(array_unique(array_column($run['history'],'skill'),SORT_REGULAR))];
        $image='/images/volunteer-practice/'.$run['mission'].'-'.$run['node'].'-20261023.webp';
        return $base+['node'=>$run['node'],'number'=>min(6,count($run['history'])+1),'image'=>$image,'alt'=>$node['alt']??$mission['alt'],'title'=>$node['title'],'prompt'=>$node['prompt'],'options'=>array_column($node['options'],'label'),'feedback'=>$run['feedback']??null];
    }
    public static function start(array $user,string $mission,bool $restart=false): array {
        if(!MapsVolunteerTraining::progress($user)['theory_completed'])throw new DomainException('ჯერ ყველა გაკვეთილის ტესტი გაიარე. / Complete all lesson tests first.');
        if(!isset(self::missions()[$mission]))throw new DomainException('მისია ვერ მოიძებნა. / Mission not found.');
        $run=self::ownedRun($user);
        if(!$restart&&$run&&$run['mission']===$mission&&$run['node']!=='done')return self::current($user);
        $_SESSION['volunteer_practice_run']=['version'=>MapsVolunteerTraining::PRACTICAL_VERSION,'user'=>(string)$user['id'],'mission'=>$mission,'node'=>'meet','turn'=>bin2hex(random_bytes(16)),'history'=>[],'reconsidered'=>0];
        return self::current($user);
    }
    public static function choose(array $user,string $mission,string $turn,$choice,?callable $save=null): array {
        if(!MapsVolunteerTraining::progress($user)['theory_completed'])throw new DomainException('ჯერ ტესტები გაიარე. / Complete the tests first.');
        $run=self::ownedRun($user);
        if(!$run||$run['mission']!==$mission||!hash_equals($run['turn'],$turn))throw new DomainException('ნაბიჯი შეიცვალა. განაახლე მისია. / This step changed. Reload the mission.');
        $m=self::missions()[$mission]??null;$node=$m['nodes'][$run['node']]??null;
        if(!$node||!is_int($choice)||!isset($node['options'][$choice]))throw new DomainException('აირჩიე მოცემული მოქმედება. / Choose an available action.');
        $option=$node['options'][$choice];$retry=$option['next']==='retry';
        if($retry){$run['reconsidered']++;}
        else{
            $run['history'][]=['skill'=>$node['skill'],'node'=>$run['node'],'choice'=>$choice];
            $run['node']=$option['next']==='next'?$node['next']:$option['next'];
        }
        $run['turn']=bin2hex(random_bytes(16));$run['feedback']=['message'=>$option['effect'],'retry'=>$retry];
        $progress=MapsVolunteerTraining::progress($user);
        if($run['node']==='done'){
            $summary=['decisions'=>count($run['history']),'reconsidered'=>$run['reconsidered']];
            $progress=$save?$save((string)$user['id'],$mission,$summary):MapsVolunteerTraining::completePractice((string)$user['id'],$mission,$summary);
        }
        // Store only after persistence succeeds, so a failed save can be retried.
        $_SESSION['volunteer_practice_run']=$run;
        return ['run'=>self::current($user),'feedback'=>$run['feedback'],'progress'=>$progress];
    }
}
