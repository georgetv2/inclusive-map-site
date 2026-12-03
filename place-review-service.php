<?php
declare(strict_types=1);
function imv_place_review_criteria(string $category): array {return $category==='parking'?['parking']:['ramp','toilet','space','staff','parking'];}
function imv_place_review_choices(array $choices,string $category): array {
    $out=[];$answered=0;$allowed=imv_place_review_criteria($category);
    foreach(['ramp','toilet','space','staff','parking'] as $key){$value=$choices[$key]??null;if($value!==null&&(!is_int($value)||!in_array($value,[-1,0,1],true)))throw new InvalidArgumentException('invalid_choice');if(!in_array($key,$allowed,true)&&$value!==null)throw new InvalidArgumentException('irrelevant_choice');$out[$key]=$value;if($value!==null)$answered++;}
    if(!$answered)throw new InvalidArgumentException('empty_review');return $out;
}
function imv_place_review_summary(array $reviews,string $category): array {
    $summary=['count'=>0,'rating'=>null,'answers'=>0,'method'=>'observed_criteria_mean_v2'];$sum=0;$allowed=imv_place_review_criteria($category);
    foreach(['ramp','toilet','space','staff','parking'] as $key){$summary[$key]=0;$summary[$key.'Total']=0;$summary[$key.'Fair']=0;$summary[$key.'Difficult']=0;}
    foreach($reviews as $review){if(!is_array($review))continue;$seen=false;foreach($allowed as $key){$value=$review[$key]??null;if(!is_int($value)||!in_array($value,[-1,0,1],true))continue;$seen=true;$summary[$key.'Total']++;$summary['answers']++;$sum+=3+2*$value;if($value===1)$summary[$key]++;elseif($value===0)$summary[$key.'Fair']++;else$summary[$key.'Difficult']++;}if($seen)$summary['count']++;}
    if($summary['answers'])$summary['rating']=round($sum/$summary['answers'],1);return $summary;
}
function imv_place_review_save(PDO $db,int $placeId,string $user,?array $choices,bool $existingOnly=false): array {
    $locked=false;
    try{$q=$db->prepare('SELECT GET_LOCK(?,10)');$q->execute(['ih_store_place_reviews']);$locked=(bool)$q->fetchColumn();if(!$locked)throw new RuntimeException('busy');$db->beginTransaction();
        if ($choices !== null || !$existingOnly) {
            $q = $db->prepare('SELECT id FROM users WHERE id=? FOR UPDATE');
            $q->execute([$user]);
            if ($q->fetchColumn() === false) throw new DomainException('account_missing');
        }
        $q=$db->prepare('SELECT payload FROM place_reviews WHERE place_id=? FOR UPDATE');$q->execute([$placeId]);$reviews=json_decode((string)$q->fetchColumn(),true)?:[];
        if ($existingOnly && !isset($reviews[$user])) throw new DomainException('review_missing');
        if($choices===null)unset($reviews[$user]);else{$old=$reviews[$user]??[];$choices['submitted_at']=$old['submitted_at']??($old?null:gmdate('c'));$choices['updated_at']=gmdate('c');$reviews[$user]=$existingOnly?array_replace($old,$choices):$choices;}
        $q=$db->prepare('INSERT INTO place_reviews(place_id,payload) VALUES(?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload)');$q->execute([$placeId,json_encode($reviews,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);$db->commit();return ['reviews'=>$reviews,'my_review'=>$reviews[$user]??null];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}finally{if($locked){$q=$db->prepare('SELECT RELEASE_LOCK(?)');$q->execute(['ih_store_place_reviews']);}}
}
