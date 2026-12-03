<?php
// Additional project information; existing project records and role labels stay compatible.
function pw_schema(PDO $db): void {
    if($db->query("SHOW TABLES LIKE 'community_project_workspace'")->fetchColumn() && $db->query("SHOW TABLES LIKE 'community_project_tasks'")->fetchColumn())return;
    $db->exec("CREATE TABLE IF NOT EXISTS community_project_workspace (project_id VARCHAR(32) PRIMARY KEY, payload MEDIUMTEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $db->exec("CREATE TABLE IF NOT EXISTS community_project_tasks (id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, project_id VARCHAR(32) NOT NULL, title VARCHAR(180) NOT NULL, assignee_id VARCHAR(128) NOT NULL DEFAULT '', due_on DATE NULL, status VARCHAR(16) NOT NULL DEFAULT 'todo', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX project_tasks(project_id,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}
function pw_read(PDO $db, string $id): array {
    $q=$db->prepare('SELECT payload FROM community_project_workspace WHERE project_id=?');$q->execute([$id]);
    return array_merge(['version'=>0,'roles'=>[],'access'=>[],'recruitment'=>true,'starts_time'=>'','duration'=>'','linked_place'=>null,'cancel_reason'=>'','result_participants'=>null,'result_photos'=>[]],json_decode($q->fetchColumn()?:'{}',true)?:[]);
}
function pw_save(PDO $db,string $id,array $data): void {
    $data['version']=(int)($data['version']??0)+1;
    $q=$db->prepare('INSERT INTO community_project_workspace(project_id,payload) VALUES(?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload)');
    $q->execute([$id,json_encode($data,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]);
}
function pw_date(string $value): bool {
    $date=DateTime::createFromFormat('!Y-m-d',$value);
    return $date && $date->format('Y-m-d')===$value;
}
function pw_counts(PDO $db,string $id): array {
    $q=$db->prepare("SELECT role_label,COUNT(*) AS filled FROM community_project_members WHERE project_id=? AND status='approved' GROUP BY role_label");$q->execute([$id]);
    return $q->fetchAll(PDO::FETCH_KEY_PAIR);
}
function pw_capacity(array $meta,string $role): ?int {
    foreach($meta['roles'] as $row)if($row['label']===$role)return $row['capacity']===null?null:(int)$row['capacity'];
    return null;
}
function pw_normalize(PDO $db,array $input,array $roles,array $previous): array {
    $raw=$input['workspace']??[];if(is_string($raw)&&strlen($raw)<=32768)$raw=json_decode($raw,true,16);
    if(!is_array($raw))projects_reply(['success'=>false,'error'=>'პროექტის პირობები არასწორია.'],422);
    $roleSettings = $raw['roles'] ?? [];
    $accessSettings = $raw['access'] ?? [];
    if (!is_array($roleSettings) || count($roleSettings) > 8 || !is_array($accessSettings)) {
        projects_reply(['success'=>false,'error'=>'როლები ან ადაპტაციის პირობები არასწორია.'],422);
    }
    $next=$previous;$next['roles']=[];
    foreach($roles as $label){
        $row=[];foreach($roleSettings as $candidate)if(is_array($candidate)&&($candidate['label']??'')===$label){$row=$candidate;break;}
        $capacity=$row['capacity']??null;
        if($capacity!==null&&$capacity!==''){
            $capacity=filter_var($capacity,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>100]]);
            if($capacity===false)projects_reply(['success'=>false,'error'=>'როლის რაოდენობა უნდა იყოს 1–100.'],422);
        }else $capacity=null;
        $next['roles'][]=['label'=>$label,'capacity'=>$capacity,'description'=>projects_text($row['description']??'',500)];
    }
    $next['access']=[];
    foreach(['entrance','toilet','interpreter','quiet','companion'] as $key){
        $value=$accessSettings[$key]??'unknown';if(!in_array($value,['yes','no','unknown'],true))projects_reply(['success'=>false,'error'=>'ადაპტაციის პირობა არასწორია.'],422);
        $next['access'][$key]=$value;
    }
    $next['access_note']=projects_text($raw['access_note']??'',1000);
    $next['starts_time']=projects_text($raw['starts_time']??'');
    if($next['starts_time']!==''&&!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D',$next['starts_time']))projects_reply(['success'=>false,'error'=>'დაწყების დრო არასწორია.'],422);
    $next['duration']=projects_text($raw['duration']??'',100);
    $placeId=$raw['place_id']??0;
    if ((!is_int($placeId) && !is_string($placeId)) || ($placeId !== '' && filter_var($placeId,FILTER_VALIDATE_INT,['options'=>['min_range'=>0]]) === false)) {
        projects_reply(['success'=>false,'error'=>'ობიექტის კოდი არასწორია.'],422);
    }
    $placeId=(int)$placeId;$next['linked_place']=null;
    if($placeId){
        $q=$db->prepare('SELECT payload FROM places WHERE id=? AND active=1');$q->execute([$placeId]);$row=$q->fetchColumn();
        if($row===false)projects_reply(['success'=>false,'error'=>'არჩეული ობიექტი ვერ მოიძებნა.'],422);
        $p=json_decode($row,true)?:[];
        $next['linked_place']=['id'=>$placeId,'title'=>projects_text($p['titleGE']??$p['titleEN']??('ობიექტი #'.$placeId),180)];
    }
    return $next;
}
function pw_attach(PDO $db,array &$project,bool $team=false): void {
    $project['workspace']=pw_read($db,$project['id']);$project['role_counts']=pw_counts($db,$project['id']);
    $project['tasks']=[];
    if($team){$q=$db->prepare('SELECT id,title,assignee_id,due_on,status FROM community_project_tasks WHERE project_id=? ORDER BY id LIMIT 100');$q->execute([$project['id']]);$project['tasks']=$q->fetchAll();}
}
function pw_attach_list(PDO $db,array &$projects): void {
    if(!$projects)return;$ids=array_column($projects,'id');$marks=implode(',',array_fill(0,count($ids),'?'));
    $q=$db->prepare("SELECT project_id,payload FROM community_project_workspace WHERE project_id IN ($marks)");$q->execute($ids);$meta=$q->fetchAll(PDO::FETCH_KEY_PAIR);
    $q=$db->prepare("SELECT project_id,role_label,COUNT(*) AS filled FROM community_project_members WHERE status='approved' AND project_id IN ($marks) GROUP BY project_id,role_label");$q->execute($ids);$counts=[];
    foreach($q as $r)$counts[$r['project_id']][$r['role_label']]=(int)$r['filled'];
    foreach($projects as &$p){$p['workspace']=json_decode($meta[$p['id']]??'{}',true)?:[];$p['role_counts']=$counts[$p['id']]??[];}unset($p);
}
function pw_action(PDO $db,array $project,array $input,string $user,bool $owner): void {
    $action=$input['action']??'';$id=$project['id'];$meta=pw_read($db,$id);
    $active=in_array($project['status'],['open','active'],true);
    if($action==='leave'){
        if($owner||!$active)projects_reply(['success'=>false,'error'=>'ამ პროექტის დატოვება შეუძლებელია.'],422);
        $q=$db->prepare("UPDATE community_project_members SET status='withdrawn' WHERE project_id=? AND user_id=? AND status IN ('pending','approved')");$q->execute([$id,$user]);
        if(!$q->rowCount())projects_reply(['success'=>false,'error'=>'აქტიური მონაწილეობა ვერ მოიძებნა.'],409);
        $q=$db->prepare("UPDATE community_project_tasks SET assignee_id='' WHERE project_id=? AND assignee_id=?");$q->execute([$id,$user]);
        projects_notify($db,$id,[$project['owner_id']],'update','მონაწილეობა გაუქმდა',$project['title']);projects_reply(['success'=>true]);
    }
    if(in_array($action,['stage','recruitment','remove_member','task_add','task_remove'],true)&&!$owner)projects_reply(['success'=>false,'error'=>'მოქმედება მხოლოდ პროექტის ავტორს შეუძლია.'],403);
    if(in_array($action,['stage','recruitment','remove_member','task_add','task_remove','task_status'],true)&&!$active)projects_reply(['success'=>false,'error'=>'პროექტი დახურულია.'],409);
    if($action==='recruitment'){
        if(!is_bool($input['accepting']??null))projects_reply(['success'=>false,'error'=>'გაწევრიანების პარამეტრი არასწორია.'],422);
        $meta['recruitment']=$input['accepting'];pw_save($db,$id,$meta);projects_reply(['success'=>true]);
    }
    if($action==='stage'){
        $status=$input['status']??'';
        if(!in_array($status,['active','cancelled'],true)||($status==='active'&&$project['status']!=='open'))projects_reply(['success'=>false,'error'=>'ეტაპის შეცვლა შეუძლებელია.'],422);
        if($status==='cancelled'){$meta['cancel_reason']=projects_text($input['reason']??'',1000);if(mb_strlen($meta['cancel_reason'])<10)projects_reply(['success'=>false,'error'=>'მიუთითე გაუქმების მიზეზი (მინიმუმ 10 სიმბოლო).'],422);$meta['recruitment']=false;}
        $q=$db->prepare('UPDATE community_projects SET status=? WHERE id=?');$q->execute([$status,$id]);pw_save($db,$id,$meta);
        $recipients=projects_team_ids($db,$id,$user);
        if($status==='cancelled'){$q=$db->prepare("SELECT user_id FROM community_project_members WHERE project_id=? AND status='pending'");$q->execute([$id]);$recipients=array_merge($recipients,$q->fetchAll(PDO::FETCH_COLUMN));}
        projects_notify($db,$id,$recipients,'update',$status==='cancelled'?'პროექტი გაუქმდა':'პროექტი დაიწყო',$project['title']);projects_reply(['success'=>true]);
    }
    if($action==='remove_member'){
        $target=projects_text($input['user_id']??'',128);if($target===$project['owner_id'])projects_reply(['success'=>false,'error'=>'ავტორის წაშლა შეუძლებელია.'],422);
        $q=$db->prepare("UPDATE community_project_members SET status='removed' WHERE project_id=? AND user_id=? AND status='approved'");$q->execute([$id,$target]);
        if(!$q->rowCount())projects_reply(['success'=>false,'error'=>'მონაწილე ვერ მოიძებნა.'],409);
        $q=$db->prepare("UPDATE community_project_tasks SET assignee_id='' WHERE project_id=? AND assignee_id=?");$q->execute([$id,$target]);
        projects_notify($db,$id,[$target],'update','პროექტში მონაწილეობა დასრულდა',$project['title']);projects_reply(['success'=>true]);
    }
    if($action==='task_add'){
        $title=projects_text($input['title']??'',180);$assignee=projects_text($input['assignee_id']??'',128);$due=projects_text($input['due_on']??'',10);
        if(mb_strlen($title)<4||($due!==''&&!pw_date($due)))projects_reply(['success'=>false,'error'=>'შეამოწმე დავალების სათაური და თარიღი.'],422);
        $q=$db->prepare('SELECT COUNT(*) FROM community_project_tasks WHERE project_id=?');$q->execute([$id]);if((int)$q->fetchColumn()>=100)projects_reply(['success'=>false,'error'=>'პროექტზე მაქსიმუმ 100 დავალებაა შესაძლებელი.'],422);
        if($assignee!==''&&$assignee!==$project['owner_id']){$q=$db->prepare("SELECT 1 FROM community_project_members WHERE project_id=? AND user_id=? AND status='approved'");$q->execute([$id,$assignee]);if(!$q->fetchColumn())projects_reply(['success'=>false,'error'=>'აირჩიე გუნდის წევრი.'],422);}
        $q=$db->prepare('INSERT INTO community_project_tasks(project_id,title,assignee_id,due_on) VALUES(?,?,?,?)');$q->execute([$id,$title,$assignee,$due?:null]);
        if($assignee!==''&&$assignee!==$user)projects_notify($db,$id,[$assignee],'update','ახალი დავალება პროექტში',$project['title'].' · '.$title);
        projects_reply(['success'=>true]);
    }
    if(in_array($action,['task_status','task_remove'],true)){
        $q=$db->prepare('SELECT id,assignee_id FROM community_project_tasks WHERE id=? AND project_id=?');$q->execute([(int)($input['task_id']??0),$id]);$task=$q->fetch();
        if(!$task)projects_reply(['success'=>false,'error'=>'დავალება ვერ მოიძებნა.'],404);
        if($action==='task_remove'){$q=$db->prepare('DELETE FROM community_project_tasks WHERE id=? AND project_id=?');$q->execute([$task['id'],$id]);}
        else{
            if(!$owner){$q=$db->prepare("SELECT 1 FROM community_project_members WHERE project_id=? AND user_id=? AND status='approved'");$q->execute([$id,$user]);if($task['assignee_id']!==$user||!$q->fetchColumn())projects_reply(['success'=>false,'error'=>'ამ დავალების შეცვლა არ შეგიძლია.'],403);}
            $status=$input['status']??'';if(!in_array($status,['todo','doing','done'],true))projects_reply(['success'=>false,'error'=>'არასწორი სტატუსი.'],422);
            $q=$db->prepare('UPDATE community_project_tasks SET status=? WHERE id=? AND project_id=?');$q->execute([$status,$task['id'],$id]);
        }
        projects_reply(['success'=>true]);
    }
}
