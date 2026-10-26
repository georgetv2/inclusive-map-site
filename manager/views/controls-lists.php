<?php
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }
function mc_user_name($id): string { global $users; foreach ($users as $user) if ((string)$user['id']===(string)$id) return (string)($user['full_name']??$user['username']??$id); return (string)$id; }
function mc_record_list(array $rows,array $columns,string $tab,string $parameter,string $selected=''): void {
    if ($selected!=='') { echo '<div class="mc-toolbar"><a class="btn btn-secondary" href="?tab='.mc_escape($tab).'">← სიაში დაბრუნება</a></div>'; return; }
    echo '<section class="mc-record-list"><div class="mc-toolbar"><label class="mc-search">ძებნა<input type="search" placeholder="მოძებნეთ სახელით ან სხვა მონაცემით" aria-label="ჩანაწერების ძებნა"></label><span class="mc-count">სულ '.count($rows).' ჩანაწერი</span></div><div class="table-responsive"><table><thead><tr>';
    foreach($columns as $label) echo '<th>'.mc_escape($label).'</th>'; echo '<th>მოქმედება</th></tr></thead><tbody>';
    foreach($rows as $row){echo '<tr>';foreach($columns as$key=>$label)echo '<td>'.mc_escape($row[$key]??'').'</td>';echo '<td><a class="btn btn-primary btn-sm" href="?tab='.mc_escape($tab).'&amp;'.mc_escape($parameter).'='.rawurlencode((string)$row['id']).'">რედაქტირება</a></td></tr>';}
    echo '</tbody></table></div><p class="mc-empty" hidden>ჩანაწერი ვერ მოიძებნა.</p><div class="mc-pagination"><button type="button" class="btn btn-secondary" data-page="-1">წინა</button><span aria-live="polite"></span><button type="button" class="btn btn-secondary" data-page="1">შემდეგი</button></div></section>';
}
function mc_users_list(string $tab,string $selected): void { global $users;$rows=[];foreach($users as$user)$rows[]=['id'=>$user['id'],'name'=>$user['full_name']??'','username'=>$user['username']??'','email'=>$user['email']??'','role'=>($user['role']??'')==='volunteer'?'მოხალისე':'მომხმარებელი'];mc_record_list($rows,['name'=>'სახელი','username'=>'მომხმარებელი','email'=>'ელფოსტა','role'=>'როლი'],$tab,'user',$selected);if($selected!=='')echo '<h3 class="mc-record-title">'.mc_escape(mc_user_name($selected)).'</h3>'; }
