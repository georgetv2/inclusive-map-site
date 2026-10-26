<?php if ($active_tab === 'volunteers' && empty($_GET['edit'])): ?>
            <?php
            $missionCodeSearch = is_string($_GET['mission_code'] ?? null) ? strtoupper(trim(substr($_GET['mission_code'], 0, 50))) : '';
            $listedRequests = $missionCodeSearch === '' ? $volunteer_requests : array_filter($volunteer_requests, static function ($request) use ($missionCodeSearch) {
                return stripos((string)($request['request_code'] ?? ''), $missionCodeSearch) !== false;
            });
            require_once dirname(__DIR__) . '/outing-mission-view.php';
            $missionMembers = manager_mission_members($listedRequests, $users);
            ?>
            <div class="content-card">
                <h2 class="card-title">🤝 მოხალისეების დახმარების მოთხოვნები</h2>
                <p style="color: var(--text-muted); margin-bottom: 20px; font-size: 0.95rem;">
                    შშმ პირთა მიერ რუკაზე დატოვებული მოთხოვნები მეგზურის/მოხალისის დახმარების შესახებ.
                </p>

                <form method="GET" style="display:flex;align-items:end;gap:10px;flex-wrap:wrap;margin-bottom:20px;">
                    <input type="hidden" name="tab" value="volunteers">
                    <div style="flex:1;min-width:180px;max-width:360px;">
                        <label for="mission-code-search" style="display:block;margin-bottom:7px;">განაცხადის კოდით ძიება</label>
                        <input id="mission-code-search" type="search" name="mission_code" maxlength="50" placeholder="მაგალითად: IMV141234 ან 1234" value="<?= htmlspecialchars($missionCodeSearch, ENT_QUOTES, 'UTF-8') ?>" style="width:100%;box-sizing:border-box;">
                    </div>
                    <button type="submit" class="btn btn-primary">ძებნა</button>
                    <?php if ($missionCodeSearch !== ''): ?><a class="btn btn-secondary" href="?tab=volunteers">გასუფთავება</a><?php endif; ?>
                </form>

                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>განაცხადის კოდი</th>
                                <th>ადგილი</th>
                                <th>მომხმარებელი / მეგობრები</th>
                                <th>ტელეფონი</th>
                                <th>თარიღი / დრო</th>
                                <th>დახმარების ტიპი</th>
                                <th>შეხვედრის ადგილი</th>
                                <th>სტატუსი</th>
                                <th>მოხალისე</th>
                                <th>მოქმედება</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($listedRequests)): ?>
                                <tr>
                                    <td colspan="10" style="text-align: center; color: var(--text-muted); padding: 30px;">
                                        <?= $missionCodeSearch !== '' ? 'ამ კოდით განაცხადი ვერ მოიძებნა' : 'მოთხოვნები ჯერ არ არის გამოგზავნილი' ?>
                                    </td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($listedRequests as $req): ?>
                                    <tr>
                                        <td style="font-family:monospace;font-weight:600;white-space:nowrap;">
                                            <a href="?tab=volunteers&amp;edit=<?= rawurlencode($req['id']) ?>" style="color:var(--primary);">
                                                <?= htmlspecialchars($req['request_code'] ?? '—', ENT_QUOTES, 'UTF-8') ?>
                                            </a>
                                        </td>
                                        <td style="font-weight: 600; color: var(--text);">
                                            <?= htmlspecialchars($req['place_title'] ?? 'ადგილი #' . $req['place_id']) ?>
                                            <?php if (!empty($req['outing_id'])): $missionStops = manager_mission_stops($req); ?>
                                                <div style="font-size:0.8rem;color:var(--text-muted);margin-top:6px;">
                                                    <?= count($missionStops) ?> ობიექტი · ერთად გასვლა
                                                </div>
                                                <?php if ($missionStops): ?><details style="margin-top:6px;font-size:0.8rem;"><summary>მარშრუტის ნახვა</summary><ol style="padding-left:20px;max-width:260px;">
                                                    <?php foreach ($missionStops as $stop): ?><li><?= htmlspecialchars($stop['title'] ?? ('ობიექტი #' . ($stop['place_id'] ?? '')), ENT_QUOTES, 'UTF-8') ?></li><?php endforeach; ?>
                                                </ol></details><?php endif; ?>
                                            <?php endif; ?>
                                        </td>
                                        <td>
                                            <?= htmlspecialchars($req['user_name'] ?? '') ?>
                                            <?php if (!empty($req['outing_id'])): $members = $missionMembers[(string)$req['outing_id']] ?? []; ?>
                                                <div style="margin-top:8px;font-size:0.8rem;max-width:260px;color:var(--text-muted);">
                                                    <?php if (array_key_exists((string)$req['outing_id'], $missionMembers) && $missionMembers[(string)$req['outing_id']] === null): ?>
                                                        მეგობრების ინფორმაცია ვერ ჩაიტვირთა
                                                    <?php elseif (!$members): ?>მეგობრები არ არიან მოწვეული
                                                    <?php else: ?><strong>მეგობრები:</strong>
                                                        <?php foreach ($members as $member): ?><div style="margin-top:4px;"><?= htmlspecialchars($member['name'], ENT_QUOTES, 'UTF-8') ?> — <?= manager_mission_member_status($member['status']) ?></div><?php endforeach; ?>
                                                    <?php endif; ?>
                                                </div>
                                            <?php endif; ?>
                                        </td>
                                        <td style="font-family: monospace; font-size: 0.9rem; color: var(--primary);"><?= htmlspecialchars($req['user_phone'] ?? '') ?></td>
                                        <td>
                                            <div style="font-weight: 600;"><?= htmlspecialchars($req['date_time'] ?? '') ?></div>
                                            <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 2px;">
                                                <?= date('Y-m-d H:i', $req['timestamp']) ?>
                                            </div>
                                        </td>
                                        <td>
                                            <?php
                                            $type = $req['assistance_type'] ?? 'social';
                                            if ($type === 'wheelchair') {
                                                echo '♿ ეტლის ტარება';
                                            } elseif ($type === 'vision') {
                                                echo '👁️ ორიენტაცია';
                                            } else {
                                                echo '🤝 კომპანიონი';
                                            }
                                            ?>
                                        </td>
                                        <td>
                                            <div style="max-width: 200px; font-size: 0.85rem; color: var(--text-muted);">
                                                <?= htmlspecialchars($req['meeting_point'] ?? '') ?>
                                            </div>
                                        </td>
                                        <td>
                                            <?php if (($req['status'] ?? 'pending') === 'completed'): ?>
                                                <span style="background: rgba(148, 163, 184, 0.15); color: #64748b; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">✅ შესრულებულია</span>
                                            <?php elseif (($req['status'] ?? 'pending') === 'accepted'): ?>
                                                <span style="background: rgba(34, 197, 94, 0.15); color: #22c55e; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">🤝 დადასტურებულია</span>
                                            <?php elseif (($req['status'] ?? 'pending') === 'offered'): ?>
                                                <span style="background: rgba(234, 179, 8, 0.15); color: #eab308; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">🟡 შემოთავაზებულია</span>
                                            <?php else: ?>
                                                <span style="background: rgba(239, 68, 68, 0.15); color: #ef4444; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">⏳ მოლოდინი</span>
                                            <?php endif; ?>

                                            <?php if (!empty($req['rating'])): ?>
                                                <div style="margin-top: 6px; font-size: 0.76rem; color: #d97706; font-weight: 700;">
                                                    ⭐ <?= str_repeat('★', intval($req['rating'])) . str_repeat('☆', 5 - intval($req['rating'])) ?> (<?= intval($req['rating']) ?>/5)
                                                </div>
                                                <?php if (!empty($req['review_comment'])): ?>
                                                    <div style="font-size: 0.73rem; color: var(--text-muted); font-style: italic; margin-top: 2px; line-height: 1.2; max-width: 180px;">
                                                        💬 "<?= htmlspecialchars($req['review_comment']) ?>"
                                                    </div>
                                                <?php endif; ?>
                                            <?php endif; ?>
                                        </td>
                                        <td>
                                            <?php if (!empty($req['volunteer_name'])): ?>
                                                <div style="font-weight: 600;"><?= htmlspecialchars($req['volunteer_name']) ?></div>
                                                <div style="font-size: 0.8rem; font-family: monospace; color: var(--text-muted); margin-top: 2px;">
                                                    📞 <?= htmlspecialchars($req['volunteer_phone']) ?>
                                                </div>
                                            <?php else: ?>
                                                <span style="color: var(--text-muted); font-size: 0.85rem;">არ არის</span>
                                            <?php endif; ?>
                                        </td>
                                        <td>
                                            <div style="display: flex; gap: 8px;">
                                                <a class="btn btn-primary btn-sm" href="?tab=volunteers&amp;edit=<?= rawurlencode($req['id']) ?>">რედაქტირება</a>
                                                <form method="POST" onsubmit="return confirm('დარწმუნებული ხართ, რომ გსურთ მოთხოვნის წაშლა?');" style="display:inline;">
                                                    <input type="hidden" name="delete_request_id" value="<?= htmlspecialchars($req['id']) ?>">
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

        <!-- TAB: USERS -->
        
