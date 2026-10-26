<?php if ($active_tab === 'b2b_companies'): ?>
            <?php
            $b2b_search = isset($_GET['search']) ? trim($_GET['search']) : '';
            $b2b_sector = isset($_GET['sector']) ? trim($_GET['sector']) : '';
            $b2b_status = isset($_GET['status']) ? trim($_GET['status']) : '';
            $b2b_page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
            $b2b_per_page = 50;

            // Stats
            $total_all_b2b = count($b2b_companies);
            $total_sent_count = count(array_filter($b2b_companies, function($c) { return !empty($c['offer_sent']); }));
            $total_pending_count = $total_all_b2b - $total_sent_count;

            // Extract sectors for filter dropdown
            $sectors_list = array_values(array_unique(array_filter(array_column($b2b_companies, 'category'))));
            sort($sectors_list);

            // Filter logic
            $filtered_b2b = array_filter($b2b_companies, function($c) use ($b2b_search, $b2b_sector, $b2b_status) {
                if (!empty($b2b_sector) && ($c['category'] ?? '') !== $b2b_sector) {
                    return false;
                }
                if ($b2b_status === 'sent' && empty($c['offer_sent'])) {
                    return false;
                }
                if ($b2b_status === 'pending' && !empty($c['offer_sent'])) {
                    return false;
                }
                if (!empty($b2b_search)) {
                    $q = mb_strtolower($b2b_search, 'UTF-8');
                    $name = mb_strtolower($c['org_name'] ?? '', 'UTF-8');
                    $email = mb_strtolower($c['email'] ?? '', 'UTF-8');
                    $city = mb_strtolower($c['city'] ?? '', 'UTF-8');
                    $phone = mb_strtolower($c['phone'] ?? '', 'UTF-8');
                    if (strpos($name, $q) === false && strpos($email, $q) === false && strpos($city, $q) === false && strpos($phone, $q) === false) {
                        return false;
                    }
                }
                return true;
            });

            $total_b2b_count = count($filtered_b2b);
            $total_b2b_pages = max(1, ceil($total_b2b_count / $b2b_per_page));
            if ($b2b_page > $total_b2b_pages) $b2b_page = $total_b2b_pages;
            $offset = ($b2b_page - 1) * $b2b_per_page;
            $paged_b2b = array_slice($filtered_b2b, $offset, $b2b_per_page);
            ?>

            <div class="card">
                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                    <div>
                        <h2 class="card-title">🏢 B2B კომპანიების ბაზა შეთავაზებისთვის (<?= number_format($total_all_b2b) ?> რეალური ორგანიზაცია)</h2>
                        <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 4px;">
                            შეთავაზებების გაგზავნის პროგრესი: 
                            <strong style="color: #10b981;"><?= $total_sent_count ?> გაგზავნილია</strong> / 
                            <strong style="color: #64748b;"><?= $total_pending_count ?> გასაგზავნია</strong> 
                            (<?= number_format(($total_sent_count / max(1, $total_all_b2b)) * 100, 1) ?>%)
                        </p>
                    </div>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <form method="POST" enctype="multipart/form-data" style="display: inline-flex; align-items: center; gap: 8px; margin: 0;">
                            <input type="hidden" name="import_b2b_csv_action" value="1">
                            <label class="btn btn-secondary btn-sm" title="ატვირთეთ ნებისმიერი საკუთარი CSV ფაილი" style="background: #10b981; color: white; border: none; font-weight: 700; cursor: pointer; padding: 8px 14px; border-radius: 8px; font-size: 0.85rem; display: inline-flex; align-items: center; gap: 6px; margin: 0;">
                                📤 CSV იმპორტი
                                <input type="file" name="b2b_csv_file" accept=".csv" onchange="if(confirm('ნამდვილად გსურთ ახალი CSV ბაზის ატვირთვა?')) this.form.submit()" style="display: none;">
                            </label>
                        </form>
                        <a href="../georgian_1000_organizations_b2b_database.csv" target="_blank" class="btn btn-secondary btn-sm" style="background: #0284c7; color: white; border: none; font-weight: 700; text-decoration: none; padding: 8px 14px; border-radius: 8px; font-size: 0.85rem; display: inline-flex; align-items: center; gap: 6px;">
                            📥 CSV ექსპორტი (<?= number_format($total_all_b2b) ?>)
                        </a>
                    </div>
                </div>

                <!-- Filter Controls -->
                <div style="padding: 16px 24px; background: #f8fafc; border-bottom: 1px solid var(--border);">
                    <form method="GET" action="" style="display: flex; gap: 12px; flex-wrap: wrap; align-items: center;">
                        <input type="hidden" name="tab" value="b2b_companies">
                        
                        <div style="flex: 1; min-width: 220px;">
                            <input type="text" name="search" value="<?= htmlspecialchars($b2b_search) ?>" placeholder="🔍 ძებნა კომპანიით, მეილით, ქალაქით..." class="form-control" style="width: 100%; padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.9rem;">
                        </div>

                        <div style="width: 200px;">
                            <select name="sector" class="form-control" style="width: 100%; padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.9rem; font-weight: 600;">
                                <option value="">ყველა სექტორი (10)</option>
                                <?php foreach ($sectors_list as $sec): ?>
                                    <option value="<?= htmlspecialchars($sec) ?>" <?= $b2b_sector === $sec ? 'selected' : '' ?>>
                                        <?= htmlspecialchars($sec) ?>
                                    </option>
                                <?php endforeach; ?>
                            </select>
                        </div>

                        <div style="width: 180px;">
                            <select name="status" class="form-control" style="width: 100%; padding: 9px 14px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.9rem; font-weight: 600;">
                                <option value="">ყველა სტატუსი</option>
                                <option value="sent" <?= $b2b_status === 'sent' ? 'selected' : '' ?>>✓ გაგზავნილია (<?= $total_sent_count ?>)</option>
                                <option value="pending" <?= $b2b_status === 'pending' ? 'selected' : '' ?>>◯ გასაგზავნია (<?= $total_pending_count ?>)</option>
                            </select>
                        </div>

                        <button type="submit" class="btn btn-primary" style="background: #2563eb; color: white; padding: 9px 18px; font-weight: 700; font-size: 0.88rem; border-radius: 8px; border: none; cursor: pointer;">
                            ძებნა
                        </button>
                        
                        <?php if (!empty($b2b_search) || !empty($b2b_sector) || !empty($b2b_status)): ?>
                            <a href="?tab=b2b_companies" class="btn btn-secondary" style="background: #64748b; color: white; padding: 9px 14px; font-weight: 700; font-size: 0.88rem; border-radius: 8px; text-decoration: none;">
                                ✕ გასუფთავება
                            </a>
                        <?php endif; ?>

                        <div style="margin-left: auto; font-size: 0.88rem; font-weight: 700; color: #475569;">
                            სულ მოიძებნა: <span style="color: #2563eb; font-size: 1rem;"><?= number_format($total_b2b_count) ?></span> კომპანია 
                            <span style="color: #94a3b8; font-weight: 400;">(გვერდი <?= $b2b_page ?> / <?= $total_b2b_pages ?>)</span>
                        </div>
                    </form>
                </div>

                <!-- Data Table -->
                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 50px; text-align: center;">#</th>
                                <th>ორგანიზაციის დასახელება</th>
                                <th>სექტორი / ქალაქი</th>
                                <th>ელ-ფოსტა (Email)</th>
                                <th>შეთავაზება</th>
                                <th>ტელეფონი</th>
                                <th style="text-align: right;">მოქმედება</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($paged_b2b)): ?>
                                <tr>
                                    <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 40px 0;">კომპანიები ვერ მოიძებნა.</td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($paged_b2b as $c): ?>
                                    <tr>
                                        <td style="text-align: center; color: #94a3b8; font-weight: 600; font-size: 0.85rem;">
                                            <?= $c['id'] ?>
                                        </td>
                                        <td>
                                            <strong style="font-size: 0.93rem; color: var(--text);"><?= htmlspecialchars($c['org_name']) ?></strong>
                                            <?php if (!empty($c['website'])): ?>
                                                <br><a href="<?= htmlspecialchars($c['website']) ?>" target="_blank" style="font-size: 0.78rem; color: #0284c7; text-decoration: none; font-family: monospace;"><?= htmlspecialchars($c['website']) ?></a>
                                            <?php endif; ?>
                                        </td>
                                        <td>
                                            <span class="badge" style="background: rgba(37, 99, 235, 0.08); color: #2563eb; border: 1px solid rgba(37, 99, 235, 0.2); font-weight: 600; font-size: 0.78rem;">
                                                <?= htmlspecialchars($c['category']) ?>
                                            </span><br>
                                            <span style="font-size: 0.8rem; font-weight: 600; color: #64748b; margin-top: 2px; display: inline-block;">
                                                📍 <?= htmlspecialchars($c['city']) ?>
                                            </span>
                                        </td>
                                        <td>
                                            <!-- Email with 1-Click Copy -->
                                            <button type="button" onclick="copyB2BEmail('<?= htmlspecialchars($c['email'], ENT_QUOTES) ?>', this)" 
                                                    title="დააწკაპუნეთ მეილის დასაკოპირებლად"
                                                    style="background: #f1f5f9; border: 1px solid #cbd5e1; padding: 6px 12px; border-radius: 8px; font-family: monospace; font-size: 0.88rem; font-weight: 700; color: #0f172a; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: all 0.2s ease;">
                                                <span>📧 <?= htmlspecialchars($c['email']) ?></span>
                                                <span style="font-size: 0.75rem; background: #e2e8f0; padding: 2px 6px; border-radius: 4px; color: #475569;">📋 კოპირება</span>
                                            </button>
                                        </td>
                                        <td>
                                            <!-- Offer Sent Toggle Checkbox Button -->
                                            <form method="POST" style="display:inline;">
                                                <input type="hidden" name="toggle_b2b_offer_sent_id" value="<?= $c['id'] ?>">
                                                <?php if (!empty($c['offer_sent'])): ?>
                                                    <button type="submit" class="badge" title="დააწკაპუნეთ სტატუსის შესაცვლელად" style="background: rgba(16, 185, 129, 0.15); color: #059669; border: 1px solid rgba(16, 185, 129, 0.3); font-weight: 700; cursor: pointer; padding: 6px 12px; border-radius: 8px; font-size: 0.82rem; display: inline-flex; align-items: center; gap: 4px;">
                                                        ✓ გაგზავნილია <?= !empty($c['offer_sent_at']) ? '<span style="font-size: 0.7rem; opacity: 0.8; font-weight: 400;">(' . $c['offer_sent_at'] . ')</span>' : '' ?>
                                                    </button>
                                                <?php else: ?>
                                                    <button type="submit" class="badge" title="დააწკაპუნეთ სტატუსის შესაცვლელად" style="background: #f1f5f9; color: #64748b; border: 1px solid #cbd5e1; font-weight: 600; cursor: pointer; padding: 6px 12px; border-radius: 8px; font-size: 0.82rem; display: inline-flex; align-items: center; gap: 4px;">
                                                        ◯ გასაგზავნია
                                                    </button>
                                                <?php endif; ?>
                                            </form>
                                        </td>
                                        <td style="font-size: 0.85rem; font-family: monospace; color: #334155;">
                                            <?= htmlspecialchars($c['phone']) ?>
                                        </td>
                                        <td style="text-align: right;">
                                            <div style="display: flex; gap: 6px; justify-content: flex-end; align-items: center;">
                                                <button type="button" onclick="copyB2BEmail('<?= htmlspecialchars($c['email'], ENT_QUOTES) ?>', this)" class="btn btn-secondary btn-sm" style="background: #10b981; color: white; border: none; font-weight: 700; font-size: 0.8rem; padding: 6px 12px; border-radius: 6px; cursor: pointer;">
                                                    📋 კოპირება
                                                </button>
                                                <a href="?tab=agreement&b2b_name=<?= urlencode($c['org_name']) ?>&b2b_email=<?= urlencode($c['email']) ?>&b2b_phone=<?= urlencode($c['phone']) ?>" class="btn btn-primary btn-sm" style="background: #2563eb; color: white; text-decoration: none; font-weight: 700; font-size: 0.8rem; padding: 6px 12px; border-radius: 6px; display: inline-block;">
                                                    📄 ინვოისი / შეთანხმება
                                                </a>
                                            </div>
                                        </td>
                                    </tr>
                                <?php endforeach; ?>
                            <?php endif; ?>
                        </tbody>
                    </table>
                </div>

                <!-- Pagination (50 items per page) -->
                <?php if ($total_b2b_pages > 1): ?>
                    <div class="pagination" style="padding: 16px 24px; display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--border); flex-wrap: wrap; gap: 12px;">
                        <span class="page-info" style="font-weight: 600; color: #64748b;">
                            გვერდი <?= $b2b_page ?> / <?= $total_b2b_pages ?> (სულ: <?= number_format($total_b2b_count) ?> კომპანია, 50 თითო გვერდზე)
                        </span>
                        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                            <?php if ($b2b_page > 1): ?>
                                <a href="?tab=b2b_companies&page=1&search=<?= urlencode($b2b_search) ?>&sector=<?= urlencode($b2b_sector) ?>&status=<?= urlencode($b2b_status) ?>" class="page-link">&laquo; პირველი</a>
                                <a href="?tab=b2b_companies&page=<?= $b2b_page-1 ?>&search=<?= urlencode($b2b_search) ?>&sector=<?= urlencode($b2b_sector) ?>&status=<?= urlencode($b2b_status) ?>" class="page-link">&lsaquo; წინა</a>
                            <?php endif; ?>
                            
                            <?php
                            $start = max(1, $b2b_page - 2);
                            $end = min($total_b2b_pages, $b2b_page + 2);
                            for ($i = $start; $i <= $end; $i++): ?>
                                <a href="?tab=b2b_companies&page=<?= $i ?>&search=<?= urlencode($b2b_search) ?>&sector=<?= urlencode($b2b_sector) ?>&status=<?= urlencode($b2b_status) ?>" class="page-link <?= $i === $b2b_page ? 'active' : '' ?>"><?= $i ?></a>
                            <?php endfor; ?>
                            
                            <?php if ($b2b_page < $total_b2b_pages): ?>
                                <a href="?tab=b2b_companies&page=<?= $b2b_page+1 ?>&search=<?= urlencode($b2b_search) ?>&sector=<?= urlencode($b2b_sector) ?>&status=<?= urlencode($b2b_status) ?>" class="page-link">შემდეგი &rsaquo;</a>
                                <a href="?tab=b2b_companies&page=<?= $total_b2b_pages ?>&search=<?= urlencode($b2b_search) ?>&sector=<?= urlencode($b2b_sector) ?>&status=<?= urlencode($b2b_status) ?>" class="page-link">ბოლო &raquo;</a>
                            <?php endif; ?>
                        </div>
                    </div>
                <?php endif; ?>

            </div>

            
        <?php endif; ?>

        <!-- TAB: AGREEMENT & INVOICE GENERATOR -->
        