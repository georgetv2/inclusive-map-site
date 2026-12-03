<?php
if (empty($_SESSION['logged_in'])) { http_response_code(403); exit; }
if ($active_tab !== 'place_corrections') return;
require_once dirname(__DIR__, 2) . '/app/Support/PlaceCorrections.php';
function pcr_escape($value): string { return htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8'); }
$pcrError = '';
$pcrRows = [];
$pcrStatuses = place_correction_statuses();
$pcrCategories = place_correction_categories();
$pcrPage = max(1, min(10000, (int)($_GET['page'] ?? 1)));
try {
    $pcrDb = place_corrections_db();
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['correction_id'])) {
        if (!hash_equals((string)$_SESSION['csrf_token'], (string)($_POST['csrf_token'] ?? ''))) throw new RuntimeException('განაახლე გვერდი და სცადე ხელახლა.');
        $pcrId = (string)$_POST['correction_id'];
        $pcrStatus = (string)($_POST['status'] ?? '');
        if (!preg_match('/^[a-f0-9]{32}$/D', $pcrId) || !isset($pcrStatuses[$pcrStatus])) throw new RuntimeException('არასწორი სტატუსი.');
        $pcrQuery = $pcrDb->prepare('UPDATE place_corrections SET status=? WHERE id=?');
        $pcrQuery->execute([$pcrStatus, $pcrId]);
    }
    $pcrQuery = $pcrDb->prepare('SELECT r.*,u.username,u.payload AS user_payload FROM place_corrections r LEFT JOIN users u ON u.id=r.reporter_user_id ORDER BY r.created_at DESC,r.id DESC LIMIT 31 OFFSET ?');
    $pcrQuery->bindValue(1, ($pcrPage - 1) * 30, PDO::PARAM_INT);
    $pcrQuery->execute();
    $pcrRows = $pcrQuery->fetchAll(PDO::FETCH_ASSOC);
} catch (Throwable $error) { error_log('Correction manager: '.$error->getMessage()); $pcrError = 'მონაცემების ჩატვირთვა ან შენახვა ვერ მოხერხდა.'; }
$pcrMore = count($pcrRows) > 30;
$pcrRows = array_slice($pcrRows, 0, 30);
?>
<section class="card"><h2>ობიექტების უზუსტობები</h2><p>მომხმარებლების მიერ გამოგზავნილი ინფორმაცია. პასუხი იგზავნება პირად ადმინისტრაციის ჩატში. ობიექტის მონაცემები ავტომატურად არ იცვლება.</p>
<?php if ($pcrError): ?><p role="alert"><?= pcr_escape($pcrError) ?></p><?php endif; ?>
<?php if (!$pcrRows && !$pcrError): ?><p>შეტყობინებები ჯერ არ არის.</p><?php endif; ?>
<?php foreach ($pcrRows as $pcrRow): $pcrUser = json_decode($pcrRow['user_payload'] ?? '', true) ?: []; ?>
<article style="padding:18px 0;border-top:1px solid var(--border,#dce6eb)">
<h3><a href="/?place=<?= (int)$pcrRow['place_id'] ?>" target="_blank" rel="noopener"><?= pcr_escape($pcrRow['place_title']) ?></a></h3>
<p><strong><?= pcr_escape($pcrCategories[$pcrRow['category']] ?? $pcrRow['category']) ?></strong> · <?= pcr_escape($pcrRow['created_at']) ?> · <?= pcr_escape($pcrStatuses[$pcrRow['status']] ?? $pcrRow['status']) ?></p>
<p style="white-space:pre-wrap;overflow-wrap:anywhere"><?= pcr_escape($pcrRow['description']) ?></p>
<?php
$photoUrl = '';
if (preg_match('~\A/private-image\.php\?file=correction_[a-f0-9]{32}\.(?:jpg|png|webp)\z~', $pcrRow['photo_path'])) {
    $photoUrl = $pcrRow['photo_path'];
} elseif (preg_match('~\A/uploads/place-corrections/[a-f0-9]{32}\.(?:jpg|png|webp)\z~', $pcrRow['photo_path'])) {
    $photoUrl = '/manager/correction-photo.php?id=' . rawurlencode($pcrRow['id']);
}
if ($photoUrl !== ''): ?><a href="<?= pcr_escape($photoUrl) ?>" target="_blank" rel="noopener"><img src="<?= pcr_escape($photoUrl) ?>" alt="შეტყობინების ფოტო" loading="lazy" style="max-width:240px;max-height:180px;object-fit:contain;border-radius:10px"></a><?php endif; ?>
<p>გამომგზავნი: <?= pcr_escape($pcrUser['full_name'] ?? $pcrRow['username'] ?? 'წაშლილი მომხმარებელი') ?><?php if ($pcrRow['username']): ?> (@<?= pcr_escape($pcrRow['username']) ?>)<?php endif; ?></p>
<form method="post" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
<input type="hidden" name="csrf_token" value="<?= pcr_escape($_SESSION['csrf_token']) ?>"><input type="hidden" name="correction_id" value="<?= pcr_escape($pcrRow['id']) ?>">
<select name="status" aria-label="განხილვის სტატუსი"><?php foreach ($pcrStatuses as $key => $label): ?><option value="<?= $key ?>" <?= $pcrRow['status'] === $key ? 'selected' : '' ?>><?= pcr_escape($label) ?></option><?php endforeach; ?></select>
<button type="submit" class="btn btn-secondary">სტატუსის შენახვა</button>
<?php if ($pcrRow['username']): ?><a class="btn btn-primary" href="?tab=admin_chat&amp;correction=<?= pcr_escape($pcrRow['id']) ?>">ჩატში პასუხი</a><?php endif; ?>
</form></article><?php endforeach; ?>
<?php if ($pcrPage > 1): ?><a href="?tab=place_corrections&amp;page=<?= $pcrPage-1 ?>">წინა</a><?php endif; ?>
<?php if ($pcrMore): ?><a href="?tab=place_corrections&amp;page=<?= $pcrPage+1 ?>">შემდეგი</a><?php endif; ?>
</section>
