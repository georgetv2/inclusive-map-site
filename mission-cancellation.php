<?php
declare(strict_types=1);
/** Cancellation is a state change: retain the mission, participants and chat history. */
function imv_mission_cancel_transition(array $request,string $actor,string $expected,int $now): array {
    if($actor===''||!in_array($actor,[(string)($request['requester_id']??''),(string)($request['volunteer_id']??'')],true))throw new DomainException('forbidden');
    if(!in_array($request['status']??'',['pending','offered','accepted','confirmed'],true))throw new DomainException('invalid_status');
    if(($request['status']??'')!==$expected)throw new DomainException('stale_status');
    if((string)($request['requester_id']??'')!==$actor&&!in_array($request['status'],['offered','accepted','confirmed'],true))throw new DomainException('forbidden');
    if (($request['status'] ?? '') === 'offered' && (string)($request['requester_id'] ?? '') !== $actor) {
        throw new DomainException('withdraw_offer_required');
    }
    return array_replace($request,['status'=>'cancelled','cancelled_at'=>$now,'cancelled_by'=>$actor,'cancelled_role'=>(string)($request['requester_id']??'')===$actor?'requester':'volunteer']);
}

function imv_mission_withdraw_offer(array $request, string $actor, string $expected): array {
    if ($actor === '' || (string)($request['volunteer_id'] ?? '') !== $actor ||
        (string)($request['requester_id'] ?? '') === $actor) {
        throw new DomainException('forbidden');
    }
    if ($expected !== 'offered' || ($request['status'] ?? '') !== $expected) {
        throw new DomainException('stale_status');
    }
    return array_replace($request, [
        'status' => 'pending',
        'volunteer_id' => '',
        'volunteer_name' => '',
        'volunteer_phone' => '',
        'volunteer_age' => 0,
    ]);
}
