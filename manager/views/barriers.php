<?php if ($active_tab === 'barriers' && empty($_GET['edit'])): ?>
<?php
require_once dirname(__DIR__, 2) . '/app/Support/BarrierReports.php';
$barrierRows = [];$barrierPage=max(1,min(10000,(int)($_GET['page']??1)));$barrierOffset=($barrierPage-1)*50;
$barrierError = '';
try {
    $query = barrier_reports_db()->prepare('SELECT id,category,severity,address,description,latitude,longitude,photo_path,status,moderator_note,created_at FROM barrier_reports ORDER BY created_at DESC LIMIT 51 OFFSET ?');
    $query->bindValue(1, $barrierOffset, PDO::PARAM_INT);
    $query->execute();
    $barrierRows = $query->fetchAll();
} catch (Throwable $error) {
    error_log('Barrier manager list: ' . $error->getMessage());
    $barrierError = 'ბარიერების სია ვერ ჩაიტვირთა.';
}
$barrierMore=count($barrierRows)>50;$barrierRows=array_slice($barrierRows,0,50);
$barrierCategoryLabels = [
    'stairs_no_ramp' => 'კიბე პანდუსის გარეშე',
    'blocked_path' => 'ჩახერგილი ბილიკი / ტროტუარი',
    'damaged_ramp' => 'დაზიანებული პანდუსი',
    'broken_traffic_light' => 'გაუმართავი ხმოვანი შუქნიშანი',
    'inaccessible_door' => 'არაადაპტირებული შესასვლელი',
    'inaccessible_toilet' => 'არაადაპტირებული საპირფარეშო',
    'other_barrier' => 'სხვა ფიზიკური ბარიერი',
];
$barrierStatusLabels = [
    'pending' => 'განხილვას ელოდება',
    'verified' => 'დადასტურებულია',
    'in_progress' => 'მუშავდება',
    'resolved' => 'მოგვარებულია',
    'rejected' => 'არ დადასტურდა',
];
?>
<div class="content-card">
    <h2 class="card-title">ბარიერების შეტყობინებები</h2>
    <p style="color:var(--text-muted);margin-bottom:20px;">სკანერის რეჟიმებიდან გამოგზავნილი შეტყობინებები. ფოტო და მდებარეობა გადაამოწმეთ, შემდეგ განაახლეთ სტატუსი.</p>
    <?php if ($barrierError): ?>
        <p><?= htmlspecialchars($barrierError, ENT_QUOTES, 'UTF-8') ?></p>
    <?php elseif (!$barrierRows): ?>
        <p style="color:var(--text-muted);">შეტყობინებები ჯერ არ არის.</p>
    <?php else: ?>
        <div class="table-responsive"><table>
            <thead><tr><th>ფოტო</th><th>ბარიერი</th><th>დეტალები</th><th>განხილვა</th></tr></thead>
            <tbody>
            <?php foreach ($barrierRows as $barrier): ?>
                <tr>
                    <?php $photoUrl = htmlspecialchars(barrier_photo_url($barrier), ENT_QUOTES, 'UTF-8'); ?>
                    <td><?php if ($photoUrl !== ''): ?><a href="<?= $photoUrl ?>" target="_blank" rel="noopener noreferrer"><img src="<?= $photoUrl ?>" alt="ბარიერის ფოტო" style="width:88px;height:88px;object-fit:cover;border-radius:10px;"></a><?php endif; ?></td>
                    <td style="min-width:190px;">
                        <strong><?= htmlspecialchars($barrierCategoryLabels[$barrier['category']] ?? $barrier['category'], ENT_QUOTES, 'UTF-8') ?></strong><br>
                        <span style="color:var(--text-muted);font-size:.85rem;"><?= htmlspecialchars($barrier['address'], ENT_QUOTES, 'UTF-8') ?></span><br>
                        <small><?= htmlspecialchars($barrier['created_at'], ENT_QUOTES, 'UTF-8') ?> · <?= $barrier['severity'] === 'critical' ? 'კრიტიკული' : 'ნაწილობრივი' ?></small>
                    </td>
                    <td style="min-width:190px;max-width:280px;">
                        <div style="white-space:pre-wrap;overflow-wrap:anywhere;"><?= htmlspecialchars($barrier['description'], ENT_QUOTES, 'UTF-8') ?></div>
                        <a href="https://www.openstreetmap.org/?mlat=<?= urlencode((string)$barrier['latitude']) ?>&amp;mlon=<?= urlencode((string)$barrier['longitude']) ?>#map=18/<?= urlencode((string)$barrier['latitude']) ?>/<?= urlencode((string)$barrier['longitude']) ?>" target="_blank" rel="noopener noreferrer">მდებარეობის ნახვა</a>
                    </td>
                    <td style="min-width:210px;"><a class="btn btn-secondary btn-sm" href="?tab=barriers&amp;edit=<?= rawurlencode($barrier['id']) ?>">რედაქტირება</a>
                        <form method="POST" action="?tab=barriers" style="display:grid;gap:8px;">
                            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($_SESSION['csrf_token'], ENT_QUOTES, 'UTF-8') ?>">
                            <input type="hidden" name="update_barrier_id" value="<?= htmlspecialchars($barrier['id'], ENT_QUOTES, 'UTF-8') ?>">
                            <select name="barrier_status" aria-label="სტატუსი">
                                <?php foreach ($barrierStatusLabels as $code => $label): ?>
                                    <option value="<?= $code ?>" <?= $barrier['status'] === $code ? 'selected' : '' ?>><?= $label ?></option>
                                <?php endforeach; ?>
                            </select>
                            <textarea name="barrier_note" rows="2" maxlength="1000" placeholder="შენიშვნა მომხსენებლისთვის"><?= htmlspecialchars((string)$barrier['moderator_note'], ENT_QUOTES, 'UTF-8') ?></textarea>
                            <button type="submit" class="btn btn-primary btn-sm">სტატუსის შენახვა</button>
                        </form>
                    </td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table></div>
    <?php endif; ?><nav class="mc-links"><?php if($barrierPage>1):?><a href="?tab=barriers&amp;page=<?= $barrierPage-1 ?>">წინა</a><?php endif;if($barrierMore):?><a href="?tab=barriers&amp;page=<?= $barrierPage+1 ?>">შემდეგი</a><?php endif;?></nav>
</div>
<?php endif; ?>
