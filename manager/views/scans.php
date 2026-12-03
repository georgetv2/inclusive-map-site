<?php if ($active_tab === 'scans' && empty($_GET['edit'])): ?>
            <?php require_once dirname(__DIR__, 2) . '/scan-photo-storage.php'; ?>
            <div class="content-card">
                <h2 class="card-title">🤖 AI კამერის სკანირების რეპორტები</h2>
                <p style="color: var(--text-muted); margin-bottom: 20px; font-size: 0.95rem;">
                    მომხმარებლების მიერ AI კამერის სკანერით გამოგზავნილი შესასვლელების რეპორტები. თქვენ შეგიძლიათ გადახედოთ AI ანალიზს და დაამატოთ ისინი რუკაზე.
                </p>

                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>ფოტო</th>
                                <th>სახელი / მისამართი</th>
                                <th>AI სტატუსი</th>
                                <th>AI ანალიზი</th>
                                <th>მომხმარებლის კომენტარი</th>
                                <th>მოქმედება</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($scans)): ?>
                                <tr>
                                    <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 30px;">
                                        რეპორტები ჯერ არ მოიძებნება
                                    </td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($scans as $scan): ?>
                                    <tr>
                                        <td>
                                            <?php if (!empty($scan['photo'])): ?>
                                                <?php $scanPhoto = imv_scan_legacy_path($scan['photo']) !== null
                                                    ? 'scan-photo.php?id=' . rawurlencode($scan['id']) : place_photo_manager_url($scan['photo']); ?>
                                                <a href="<?= htmlspecialchars($scanPhoto) ?>" target="_blank" rel="noopener noreferrer">
                                                    <img src="<?= htmlspecialchars($scanPhoto) ?>" alt="Scan" style="width: 80px; height: 80px; object-fit: cover; border-radius: 12px; border: 1px solid var(--border);">
                                                </a>
                                            <?php else: ?>
                                                <span style="color: var(--text-muted);">ფოტო არ არის</span>
                                            <?php endif; ?>
                                        </td>
                                        <td>
                                            <div style="font-weight: 600; color: var(--text);"><?= htmlspecialchars($scan['ai_title'] ?? 'განუსაზღვრელი') ?></div>
                                            <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 4px;">
                                                📍 <?= htmlspecialchars($scan['user_address'] ?: ($scan['ai_address'] ?? 'კოორდინატები: ' . $scan['lat'] . ', ' . $scan['lng'])) ?>
                                            </div>
                                            <div style="font-size: 0.75rem; color: var(--primary); margin-top: 2px;">
                                                <?= date('Y-m-d H:i', $scan['timestamp']) ?>
                                            </div>
                                        </td>
                                        <td>
                                            <?php
                                            $status = $scan['ai_status'] ?? 'unknown';
                                            if ($status === 'accessible') {
                                                echo '<span style="background: rgba(34, 197, 94, 0.15); color: #22c55e; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">♿ ადაპტირებული</span>';
                                            } elseif ($status === 'partially_accessible') {
                                                echo '<span style="background: rgba(234, 179, 8, 0.15); color: #eab308; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">⚠ ნაწილობრივ</span>';
                                            } else {
                                                echo '<span style="background: rgba(239, 68, 68, 0.15); color: #ef4444; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">❌ არაადაპტირებული</span>';
                                            }
                                            ?>
                                        </td>
                                        <td>
                                            <div style="max-width: 300px; font-size: 0.85rem; line-height: 1.4; color: var(--text-muted); max-height: 80px; overflow-y: auto;">
                                                <?= nl2br(htmlspecialchars($scan['ai_analysis'] ?? '')) ?>
                                            </div>
                                            <?php if (!empty($scan['ai_features'])): ?>
                                                <div style="margin-top: 6px;">
                                                    <?php foreach ($scan['ai_features'] as $feat): ?>
                                                        <span style="font-size: 0.7rem; background: rgba(255,255,255,0.06); border: 1px solid var(--border); padding: 2px 6px; border-radius: 4px; margin-right: 4px;">
                                                            <?= htmlspecialchars($feat) ?>
                                                        </span>
                                                    <?php endforeach; ?>
                                                </div>
                                            <?php endif; ?>
                                        </td>
                                        <td>
                                            <div style="max-width: 200px; font-size: 0.85rem; color: var(--text);">
                                                <?= htmlspecialchars($scan['user_comment'] ?? 'კომენტარი არ არის') ?>
                                            </div>
                                        </td>
                                        <td>
                                            <div style="display: flex; gap: 8px;">
                                                <button class="btn btn-primary btn-sm" onclick="createPlaceFromScan(<?= htmlspecialchars(json_encode($scan, JSON_INVALID_UTF8_SUBSTITUTE), ENT_QUOTES, 'UTF-8') ?>)">დამატება</button>
                                                <a class="btn btn-secondary btn-sm" href="?tab=scans&amp;edit=<?= rawurlencode($scan['id']) ?>">რედაქტირება</a>
<form method="POST" onsubmit="return confirm('დარწმუნებული ხართ, რომ გსურთ რეპორტის წაშლა?');" style="display:inline;">
                                                    <input type="hidden" name="delete_scan_id" value="<?= htmlspecialchars($scan['id']) ?>">
                                                    <button type="submit" class="btn btn-danger btn-sm">წაშლა</button>
                                                </form>
                                            </div>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        <?php endif; ?>

        <!-- TAB: VOLUNTEERS -->
