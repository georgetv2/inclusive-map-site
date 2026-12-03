<?php if ($active_tab === 'place_requests' && empty($_GET['edit'])): ?>
            <div class="card">
                <div class="card-header">
                    <h2 class="card-title">ბიზნესის განაცხადები</h2>
                </div>
                <p style="color:var(--text-muted);margin-bottom:18px;font-size:.9rem;">აქ მოდის /business გვერდიდან ობიექტის დამატების, რედაქტირებისა და ვერიფიკაციის მოთხოვნები. ძველი განაცხადებიც ამავე სიაში რჩება.</p>

                <!-- Data Table -->
                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>ორგანიზაცია</th>
                                <th>კონტაქტი</th>
                                <th>ფილიალები</th>
                                <th>თანხა</th>
                                <th>კოდი</th>
                                <th>თარიღი</th>
                                <th>სტატუსი</th>
                                <th style="text-align: right;">მოქმედება</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($place_requests)): ?>
                                <tr>
                                    <td colspan="8" style="text-align: center; color: var(--text-muted); padding: 40px 0;">განაცხადები ვერ მოიძებნა.</td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($place_requests as $req): ?>
                                    <?php 
                                    $isAdminAdded = ($req['created_by'] ?? '') === 'admin' || strpos($req['id'] ?? '', 'pr_') === 0;
                                    ?>
                                    <tr>
                                        <td>
                                            <div style="font-weight: 700; color: var(--text); font-size: 0.92rem;">
                                                <?= htmlspecialchars($req['org_name']) ?>
                                            </div>
                                            <?php if (($req['created_by'] ?? '') === 'business_page'): ?>
                                                <small><?= htmlspecialchars(['add'=>'ობიექტის დამატება','edit'=>'ობიექტის რედაქტირება','claim'=>'ობიექტის მართვა','review'=>'ვერიფიკაციის მოთხოვნა'][$req['request_kind'] ?? ''] ?? 'ბიზნესის განაცხადი') ?> · <?= htmlspecialchars($req['request_address'] ?? '') ?></small>
                                                <?php if (isset($req['requested_features'])): ?>
                                                    <details style="margin-top:7px;max-width:330px;font-size:.77rem;line-height:1.5"><summary style="cursor:pointer;color:var(--primary)">განაცხადის დეტალები და ფოტოები</summary>
                                                        <?php if (!empty($req['place_id'])): ?><div>ობიექტის ID: <?= (int)$req['place_id'] ?></div><?php endif; ?>
                                                        <?php if (!empty($req['original_name'])): ?><div>არსებული: <?= htmlspecialchars($req['original_name']) ?> · <?= htmlspecialchars($req['original_address'] ?? '') ?></div><?php endif; ?>
                                                        <div>მოთხოვნილი ადაპტაცია: <?= htmlspecialchars(implode(', ', array_map(function ($feature) { return ['wheelchair'=>'შესასვლელი','ramp'=>'პანდუსი','seating'=>'შიდა სივრცე','toilet'=>'საპირფარეშო','parking'=>'პარკინგი'][$feature] ?? $feature; }, $req['requested_features']))) ?></div>
                                                        <?php if (!empty($req['original_features'])): ?><div>არსებული ადაპტაცია: <?= htmlspecialchars(implode(', ', $req['original_features'])) ?></div><?php endif; ?>
                                                        <?php $googleMapsLink = maps_security_google_maps_link($req['google_maps_link'] ?? ''); if ($googleMapsLink): ?><div><a href="<?= htmlspecialchars($googleMapsLink, ENT_QUOTES, 'UTF-8') ?>" target="_blank" rel="noopener noreferrer">Google Maps</a></div><?php endif; ?>
                                                        <?php if (!empty($req['request_details'])): ?><div>შენიშვნა: <?= nl2br(htmlspecialchars($req['request_details'])) ?></div><?php endif; ?>
                                                        <?php if (!empty($req['existing_photo'])): ?><div><a href="/<?= htmlspecialchars(ltrim($req['existing_photo'], '/')) ?>" target="_blank" rel="noopener noreferrer">საიტზე არსებული ფოტო</a></div><?php endif; ?>
                                                        <?php foreach (($req['attachments'] ?? []) as $field => $file): ?><div><a href="business-request-file.php?id=<?= urlencode($req['id']) ?>&amp;field=<?= urlencode($field) ?>" target="_blank" rel="noopener noreferrer"><?= htmlspecialchars(['venue_photo'=>'ახალი მთავარი ფოტო','evidence_wheelchair'=>'შესასვლელის ფოტო','evidence_ramp'=>'პანდუსის ფოტო','evidence_seating'=>'შიდა სივრცის ფოტო','evidence_toilet'=>'საპირფარეშოს ფოტო','evidence_parking'=>'პარკინგის ფოტო'][preg_replace('/_[bc]$/','',$field)] ?? 'ფოტო') ?></a></div><?php endforeach; ?>
                                                    </details>
                                                <?php elseif (!empty($req['request_details'])): ?><small><?= htmlspecialchars($req['request_details']) ?></small><?php endif; ?>
                                            <?php endif; ?>
                                            <div style="margin-top: 4px;">
                                                <?php if ($isAdminAdded): ?>
                                                    <span class="badge" style="background: rgba(147, 51, 234, 0.1); color: #9333ea; border: 1px solid rgba(147, 51, 234, 0.25); font-weight: 700; font-size: 0.72rem; padding: 2px 8px; border-radius: 12px; display: inline-flex; align-items: center; gap: 4px;">
                                                        ⚙️ ადმინისტრატორი
                                                    </span>
                                                <?php else: ?>
                                                    <span class="badge" style="background: rgba(37, 99, 235, 0.1); color: #2563eb; border: 1px solid rgba(37, 99, 235, 0.25); font-weight: 700; font-size: 0.72rem; padding: 2px 8px; border-radius: 12px; display: inline-flex; align-items: center; gap: 4px;">
                                                        🌐 საიტიდან
                                                    </span>
                                                <?php endif; ?>
                                            </div>
                                        </td>
                                        <td>
                                            <span style="font-size: 0.85rem; font-weight: 600;"><?= htmlspecialchars($req['contact_name']) ?></span><br>
                                            <span style="font-size: 0.8rem; color: var(--text-muted);">
                                                 <?= htmlspecialchars($req['contact_phone']) ?><br>
                                                 <?= htmlspecialchars($req['contact_email']) ?>
                                            </span>
                                        </td>
                                        <td>
                                            <span class="badge badge-unverified" style="font-weight: 700; background: rgba(37, 99, 235, 0.08); color: var(--primary);">
                                                <?= count($req['addresses'] ?? []) ?> მისამართი
                                            </span>
                                        </td>
                                        <td>
                                            <strong style="color: #16a34a;"><?= ($req['created_by'] ?? '') === 'business_page' ? 'უფასო' : htmlspecialchars($req['amount']) . ' GEL' ?></strong>
                                        </td>
                                        <td>
                                            <span style="font-family: monospace; font-size: 0.95rem; font-weight: 700; background: rgba(37, 99, 235, 0.08); border: 1px solid rgba(37, 99, 235, 0.15); padding: 3px 6px; border-radius: 6px; color: var(--primary);">
                                                <?= htmlspecialchars($req['invoice_code'] ?: '—') ?>
                                            </span>
                                        </td>
                                        <td style="font-size: 0.8rem; color: var(--text-muted);">
                                            <?= date('Y-m-d H:i', $req['timestamp']) ?>
                                        </td>
                                        <td>
                                            <?php if (($req['created_by']??'')==='business_page'): ?><span class="badge"><?= htmlspecialchars(['approved'=>'დამუშავებულია','rejected'=>'უარყოფილია','pending'=>'მოლოდინში'][$req['review_status']??'pending']??'მოლოდინში') ?></span><?php if(!empty($req['reviewed_at'])): ?><small><?= htmlspecialchars($req['reviewed_at']) ?></small><?php endif; ?>
                                            <?php elseif ($req['payment_status'] === 'paid'): ?>
                                                <span class="badge badge-verified">გადახდილი</span>
                                            <?php elseif ($req['payment_status'] === 'rejected'): ?>
                                                <span class="badge" style="background: #fef2f2; color: #dc2626; border: 1px solid #fee2e2;">უარყოფილი</span>
                                            <?php else: ?>
                                                <span class="badge" style="background: #fffbeb; color: #d97706; border: 1px solid #fef3c7;">მოდერაცია</span>
                                            <?php endif; ?>
                                        </td>
                                        <td style="text-align: right;">
                                            <div style="display: flex; gap: 6px; justify-content: flex-end; align-items: center;">
                                                <?php if (($req['created_by']??'')==='business_page'): ?>
                                                <a class="btn btn-secondary btn-sm" href="?tab=place_requests&amp;edit=<?= rawurlencode($req['id']) ?>">განაცხადის დამუშავება</a>
                                                <?php endif; ?>
                                                <?php if (($req['created_by'] ?? '') !== 'business_page'): ?><a href="../<?= htmlspecialchars(maps_document_link('print_invoice.php', $req), ENT_QUOTES, 'UTF-8') ?>" target="_blank" class="btn btn-secondary btn-sm" style="background-color: #2563eb; color: white; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; height: 32px; font-size: 0.8rem; font-weight: bold; border-radius: 4px; padding: 0 10px;">ინვოისი</a>
                                                <a href="../<?= htmlspecialchars(maps_document_link('print_agreement.php', $req), ENT_QUOTES, 'UTF-8') ?>" target="_blank" class="btn btn-secondary btn-sm" style="background-color: #059669; color: white; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; height: 32px; font-size: 0.8rem; font-weight: bold; border-radius: 4px; padding: 0 10px;">ხელშეკრულება</a>
                                                <button class="btn btn-secondary btn-sm" data-request-branches="<?= htmlspecialchars(json_encode($req, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT), ENT_QUOTES, 'UTF-8') ?>">ფილიალები</button><?php endif; ?>
                                                
                                                <?php if ($req['payment_status'] === 'pending' && ($req['created_by'] ?? '') !== 'business_page'): ?>
                                                    <form method="POST" style="display:inline;" onsubmit="return confirm('დარწმუნებული ხართ, რომ გადახდა აისახა საბანკო ანგარიშზე და გსურთ ობიექტების რუკაზე გამოჩენა?');">
                                                        <input type="hidden" name="approve_place_request_id" value="<?= $req['id'] ?>">
                                                        <button type="submit" class="btn btn-primary btn-sm" style="background-color: #16a34a;">გადახდა</button>
                                                    </form>
                                                    <form method="POST" style="display:inline;" onsubmit="return confirm('დარწმუნებული ხართ, რომ გსურთ უარყოფა?');">
                                                        <input type="hidden" name="reject_place_request_id" value="<?= $req['id'] ?>">
                                                        <button type="submit" class="btn btn-danger btn-sm" style="background-color: #ef4444;">უარყოფა</button>
                                                    </form>
                                                <?php endif; ?>
                                                
                                                <a class="btn btn-secondary btn-sm" href="?tab=place_requests&amp;edit=<?= rawurlencode($req['id']) ?>">რედაქტირება</a>
<form method="POST" onsubmit="return confirm('დარწმუნებული ხართ, რომ გსურთ განაცხადის წაშლა?');" style="display:inline;">
                                                    <input type="hidden" name="delete_place_request_id" value="<?= $req['id'] ?>">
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

        <!-- TAB: B2B COMPANIES DATABASE (1,000 Companies) -->
        
