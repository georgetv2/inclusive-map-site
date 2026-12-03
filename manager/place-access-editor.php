<?php
declare(strict_types=1);
function ee_access_state(array $place,string $field): string {
    $feature=['step_free'=>'wheelchair','restroom'=>'toilet'][$field]??$field;
    $answer=$place['verificationChecks'][$field]['answer']??null;
    if(in_array($answer,['yes','no','unknown'],true))return $answer;if($answer==='na')return 'no';
    $profile=['step_free'=>'entrance','restroom'=>'toilet'][$field]??$field;
    $google=['step_free'=>'entrance','restroom'=>'restroom','parking'=>'parking','seating'=>'seating'][$field]??null;
    $value=$place['accessProfile'][$profile]??null;$imported=$google!==null?($place['googleAccessibility'][$google]??null):null;
    $yes=in_array($feature,(array)($place['features']??[]),true)||$value==='yes'||$imported===true;$no=$value==='no'||$imported===false;
    return $yes&&$no?'unknown':($yes?'yes':($no?'no':'unknown'));
}
function ee_access_comment_sections(): array {
    return [
        'entrance' => 'შესასვლელი და პანდუსი',
        'interior' => 'შიდა სივრცე',
        'restroom' => 'სველი წერტილი',
        'parking' => 'პარკინგი',
    ];
}
function ee_update_access(array &$place,array $input): void {
    $status=(string)($input['verification_status']??'');if(!in_array($status,['yes','no'],true))throw new InvalidArgumentException('აირჩიეთ ვერიფიკაციის სტატუსი.');
    $date=(string)($input['checked_at']??'');if($date!==''&&(!preg_match('/^\d{4}-\d{2}-\d{2}$/',$date)||!checkdate((int)substr($date,5,2),(int)substr($date,8,2),(int)substr($date,0,4))))throw new InvalidArgumentException('თარიღი არასწორია.');
    $fields=['step_free','ramp','interior','restroom','parking_exists','parking'];$answers=[];
    foreach($fields as $field){$answer=$input['access_answers'][$field]??'';if(!in_array($answer,['yes','no','unknown'],true))throw new InvalidArgumentException('აირჩიეთ ადაპტაციის პასუხი.');$answers[$field]=$answer;}
    $extra=[];foreach(['braille','seating','path']as $field)if(isset($input['access_extra'][$field])){$answer=$input['access_extra'][$field];if(!in_array($answer,['yes','no','unknown'],true))throw new InvalidArgumentException('ადაპტაციის პასუხი არასწორია.');$extra[$field]=$answer;}
    $comments=[];
    if (array_key_exists('access_comments', $input)) {
        if (!is_array($input['access_comments'])) {
            throw new InvalidArgumentException('კომენტარი არასწორია.');
        }
        foreach (ee_access_comment_sections() as $section => $label) {
            foreach (['GE', 'EN'] as $locale) {
                $key = $section . 'AdminComment' . $locale;
                if (!array_key_exists($key, $input['access_comments'])) continue;
                $value = $input['access_comments'][$key];
                if (!is_string($value) || !mb_check_encoding($value, 'UTF-8') || mb_strlen($value, 'UTF-8') > 1000) {
                    throw new InvalidArgumentException('კომენტარი უნდა იყოს მაქსიმუმ 1000 სიმბოლო.');
                }
                $comments[$key] = trim($value);
            }
        }
    }
    foreach ($comments as $key => $comment) {
        if ($comment === '') unset($place['details'][$key]);
        else $place['details'][$key] = $comment;
    }
    $place['verified']=$status==='yes';$place['details']['checkedAt']=$date;$place['accessibilityCheckedAt']=$date;
    foreach(array_merge($answers,$extra)as $field=>$answer){
        $place['verificationChecks'][$field]=['answer'=>$answer,'checkedAt'=>$date];$profile=['step_free'=>'entrance','restroom'=>'toilet'][$field]??$field;$place['accessProfile'][$profile]=$answer;
        $google=['step_free'=>'entrance','restroom'=>'restroom','parking'=>'parking','seating'=>'seating'][$field]??null;if($google!==null)$place['googleAccessibility'][$google]=$answer==='unknown'?null:$answer==='yes';
        $feature=['step_free'=>'wheelchair','restroom'=>'toilet','ramp'=>'ramp','parking'=>'parking','braille'=>'braille','seating'=>'seating','path'=>'path'][$field]??null;
        if($feature!==null){$place['features']=array_values(array_diff((array)($place['features']??[]),[$feature]));if($answer==='yes')$place['features'][]=$feature;}
    }
    $groups=['entrance'=>['step_free','ramp'],'interior'=>['interior'],'restroom'=>['restroom'],'parking'=>['parking_exists','parking']];
    $labels=['step_free'=>['უსაფეხურო შესასვლელი','Step-free entrance'],'ramp'=>['პანდუსი','Ramp'],'interior'=>['ეტლით გადაადგილება შიდა სივრცეში','Wheelchair circulation indoors'],'restroom'=>['ადაპტირებული საპირფარეშო','Accessible restroom'],'parking_exists'=>['საკუთარი პარკინგი','On-site parking'],'parking'=>['ადაპტირებული პარკინგი','Accessible parking']];
    foreach($groups as $section=>$group)foreach(['GE','EN']as $i=>$lang){$old=preg_split('/\R/',(string)($place['details'][$section.$lang]??''));$notes=[];foreach($old as $line){$generated=false;foreach($group as $field)if(str_starts_with(trim($line),$labels[$field][$i].':'))$generated=true;if(!$generated&&trim($line)!=='')$notes[]=$line;}$lines=[];foreach($group as $field)$lines[]=$labels[$field][$i].': '.($lang==='GE'?['yes'=>'კი','no'=>'არა','unknown'=>'უცნობია']:['yes'=>'Yes','no'=>'No','unknown'=>'Unknown'])[$answers[$field]];$place['details'][$section.$lang]=implode("\n",array_merge($lines,$notes));}
}
