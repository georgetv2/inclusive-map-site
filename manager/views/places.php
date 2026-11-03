<?php if ($active_tab === 'places' && empty($_GET['edit'])): ?>
            <?php
            $photoPlaceNames = [];
            $listPlacePhotos = [];
            foreach ($placePhotos as $listPhoto) {
                if (($listPhoto['status'] ?? '') !== 'approved') continue;
                $listPlaceId = (int)($listPhoto['place_id'] ?? 0);
                $listPriority = !empty($listPhoto['is_cover']) ? 2 : (($listPhoto['category'] ?? '') === 'place' ? 1 : 0);
                if (!isset($listPlacePhotos[$listPlaceId]) || $listPriority > $listPlacePhotos[$listPlaceId]['priority']) {
                    $listPublicPhoto = place_photo_public_record($listPhoto);
                    $listPlacePhotos[$listPlaceId] = ['priority'=>$listPriority, 'url'=>place_photo_manager_url($listPublicPhoto['thumb'])];
                }
            }
            foreach ($places as $photoPlace) $photoPlaceNames[(int) ($photoPlace['id'] ?? 0)] = (string) ($photoPlace['titleGE'] ?? '');
            $photoFilterId = max(0, (int) ($_GET['photo_place_id'] ?? 0));
            $managedPhotos = array_values(array_filter($placePhotos, static function ($photo) use ($photoFilterId) {
                return is_array($photo) && ($photoFilterId === 0 ? ($photo['status'] ?? '') === 'pending' : (int) ($photo['place_id'] ?? 0) === $photoFilterId);
            }));
            $pendingCount=count($managedPhotos);$photoPage=max(1,(int)($_GET['photo_page']??1));$managedPhotos=array_slice($managedPhotos,($photoPage-1)*20,20);
            ?>
            <details class="card" style="margin-bottom:20px;" <?= isset($_GET['photo_page'])?'open':'' ?>>
                <summary class="card-title" style="cursor:pointer">დასამტკიცებელი ფოტოები (<?= $pendingCount ?>)</summary>
                <p>კონკრეტული ობიექტის ყველა ფოტო მის რედაქტირებაში, „ფოტოების“ ჩანართშია.</p>
                <?php if (!$managedPhotos): ?><p>ფოტოები არ მოიძებნა.</p><?php endif; ?>
                <?php foreach ($managedPhotos as $photo):
                    $photoId = (string) ($photo['id'] ?? '');
                    if (!preg_match('/^[a-f0-9]{32}$/', $photoId)) continue;
                    $approved = ($photo['status'] ?? '') === 'approved';
                    $photoUrl = $approved ? place_photo_manager_url(place_photo_public_record($photo)['thumb']) : 'photo-preview.php?id=' . urlencode($photoId);
                    $fullPhotoUrl = $approved ? place_photo_manager_url(place_photo_public_record($photo)['full']) : 'photo-preview.php?id=' . urlencode($photoId) . '&size=full';
                ?>
                    <div style="display:flex;gap:12px;align-items:center;border-top:1px solid var(--border);padding:10px 0;">
                        <a href="<?= htmlspecialchars($fullPhotoUrl, ENT_QUOTES, 'UTF-8') ?>" target="_blank" rel="noopener"><img src="<?= htmlspecialchars($photoUrl, ENT_QUOTES, 'UTF-8') ?>" alt="ფოტოს ნახვა" loading="lazy" style="width:90px;height:68px;object-fit:cover;border-radius:8px;"></a>
                        <div style="flex:1;min-width:0;">
                            <strong><?= htmlspecialchars($photoPlaceNames[(int) ($photo['place_id'] ?? 0)] ?? ('#' . ($photo['place_id'] ?? '')), ENT_QUOTES, 'UTF-8') ?></strong><br>
                            <small>№<?= (int) ($photo['place_id'] ?? 0) ?> · <?= htmlspecialchars((string) ($photo['category'] ?? ''), ENT_QUOTES, 'UTF-8') ?> · <?= $approved ? 'გამოქვეყნებულია' : 'ელოდება დამტკიცებას' ?></small>
                        </div>
                        <?php if (!$approved): ?>
                        <form method="POST"><input type="hidden" name="place_photo_id" value="<?= htmlspecialchars($photoId, ENT_QUOTES, 'UTF-8') ?>"><button class="btn btn-primary" name="place_photo_action" value="approve">დამტკიცება</button></form>
                        <?php endif; ?>
                        <form method="POST" onsubmit="return confirm('წაიშალოს ფოტო?')"><input type="hidden" name="place_photo_id" value="<?= htmlspecialchars($photoId, ENT_QUOTES, 'UTF-8') ?>"><button class="btn btn-secondary" name="place_photo_action" value="<?= $approved ? 'delete' : 'reject' ?>"><?= $approved ? 'წაშლა' : 'უარყოფა' ?></button></form>
                    </div>
                <?php endforeach; ?><nav class="mc-links"><?php if($photoPage>1):?><a href="?tab=places&amp;photo_page=<?= $photoPage-1 ?>">წინა</a><?php endif;if($pendingCount>$photoPage*20):?><a href="?tab=places&amp;photo_page=<?= $photoPage+1 ?>">შემდეგი</a><?php endif;?></nav>
            </details>
            <div class="card">
                <div class="card-header">
                    <h2 class="card-title">ლოკაციების მართვა</h2>
                    <a class="btn btn-primary" href="?tab=places&amp;edit=new">ობიექტის დამატება</a>
                </div>

                <!-- Search & Filters -->
                <form method="GET" class="filters-row place-filters">
                    <input type="hidden" name="tab" value="places">
                    <label class="place-filter-field">ძებნა
                        <input type="text" name="search" class="filter-input" placeholder="სახელი ან მისამართი" value="<?= htmlspecialchars($search, ENT_QUOTES, 'UTF-8') ?>">
                    </label>
                    
                    <label class="place-filter-field">კატეგორია
                    <select name="cat">
                        <option value="">-- ყველა კატეგორია --</option>
                        <?php foreach ($categories as $cat): ?>
                            <option value="<?= htmlspecialchars($cat['id'], ENT_QUOTES, 'UTF-8') ?>" <?= $category_filter === $cat['id'] ? 'selected' : '' ?>>
                                <?= htmlspecialchars($cat['nameGE'], ENT_QUOTES, 'UTF-8') ?>
                            </option>
                        <?php endforeach; ?>
                    </select>
                    </label>

                    <label class="place-filter-field">ვერიფიკაცია
                    <select name="ver">
                        <option value="">-- ყველა სტატუსი --</option>
                        <option value="1" <?= $verified_filter === '1' ? 'selected' : '' ?>>ვერიფიცირებული</option>
                        <option value="0" <?= $verified_filter === '0' ? 'selected' : '' ?>>არავერიფიცირებული</option>
                    </select>
                    </label>

                    <details class="place-filter-menu">
                        <summary>ბრენდები<?= $selected_brands ? ' (' . count($selected_brands) . ')' : '' ?></summary>
                        <div class="place-filter-options">
                            <input type="text" class="place-brand-search" placeholder="ბრენდის მოძებნა" aria-label="ბრენდის მოძებნა" oninput="this.parentNode.querySelectorAll('label').forEach(label => label.hidden = !label.textContent.toLocaleLowerCase().includes(this.value.toLocaleLowerCase()))">
                            <?php foreach ($brand_options as $brand => $count): ?>
                                <label><input type="checkbox" name="brands[]" value="<?= htmlspecialchars($brand, ENT_QUOTES, 'UTF-8') ?>" <?= in_array($brand, $selected_brands, true) ? 'checked' : '' ?>> <span><?= htmlspecialchars($brand_names[$brand] ?: $brand, ENT_QUOTES, 'UTF-8') ?> <small>· <?= htmlspecialchars($brand, ENT_QUOTES, 'UTF-8') ?> (<?= (int)$count ?>)</small></span></label>
                            <?php endforeach; ?>
                        </div>
                    </details>

                    <details class="place-filter-menu">
                        <summary>ადაპტაცია<?= $selected_features ? ' (' . count($selected_features) . ')' : '' ?></summary>
                        <div class="place-filter-options">
                            <?php foreach ($feature_labels as $feature => $label): ?>
                                <label><input type="checkbox" name="features[]" value="<?= htmlspecialchars($feature, ENT_QUOTES, 'UTF-8') ?>" <?= in_array($feature, $selected_features, true) ? 'checked' : '' ?>> <span><?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?></span></label>
                            <?php endforeach; ?>
                        </div>
                    </details>

                    <button type="submit" class="btn btn-secondary">ფილტრი</button>
                    <?php if ($search !== '' || $category_filter !== '' || $verified_filter !== '' || $selected_brands || $selected_features): ?>
                        <a href="?tab=places" class="btn btn-secondary">გასუფთავება</a>
                    <?php endif; ?>
                </form>
                <p class="place-filter-count">ნაპოვნია <?= $total_filtered ?> ობიექტი</p>

                <!-- Data Table -->
                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>დასახელება (GE / EN)</th>
                                <th>მისამართი</th>
                                <th>კატეგორია</th>
                                <th>ადაპტაცია</th>
                                <th>ვერიფიკაცია</th>
                                <th style="text-align: right;">მოქმედება</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($paginated_places)): ?>
                                <tr>
                                    <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 40px 0;">ობიექტები ვერ მოიძებნა.</td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($paginated_places as $p): ?>
                                    <tr>
                                        <td><?= $p['id'] ?></td>
                                        <td>
                                            <?php
                                            $listThumbnail = $listPlacePhotos[(int)$p['id']]['url'] ?? '';
                                            if ($listThumbnail === '' && preg_match('#^https://#i', (string)($p['venuePhotoUrl'] ?? ''))) $listThumbnail = $p['venuePhotoUrl'];
                                            ?>
                                            <div style="display:flex;align-items:center;gap:12px;min-width:220px;">
                                                <?php if ($listThumbnail !== ''): ?>
                                                    <img src="<?= htmlspecialchars($listThumbnail, ENT_QUOTES, 'UTF-8') ?>" alt="<?= htmlspecialchars($p['titleGE'], ENT_QUOTES, 'UTF-8') ?>" loading="lazy" decoding="async" width="76" height="58" style="width:76px;height:58px;object-fit:cover;border-radius:7px;border:1px solid var(--border);flex-shrink:0;" onerror="this.hidden=true">
                                                <?php endif; ?>
                                                <div><strong><?= htmlspecialchars($p['titleGE']) ?></strong><br>
                                                <span style="font-size:0.8rem;color:var(--text-muted);"><?= htmlspecialchars($p['titleEN']) ?></span></div>
                                            </div>
                                        </td>
                                        <td>
                                            <span style="font-size: 0.85rem;"><?= htmlspecialchars($p['addressGE'] ?: $p['addressEN']) ?></span>
                                        </td>
                                        <td>
                                            <?php
                                            $cat_emoji = '🏢';
                                            $cat_title = $p['category'];
                                            if ($p['category'] === 'other') {
                                                $cat_emoji = '🏢';
                                                $cat_title = 'სხვა';
                                            } else {
                                                foreach ($categories as $cat) {
                                                    if ($cat['id'] === $p['category']) {
                                                        $cat_emoji = $cat['emoji'];
                                                        $cat_title = $cat['nameGE'];
                                                        break;
                                                    }
                                                }
                                            }
                                            echo htmlspecialchars($cat_title);
                                            ?>
                                        </td>
                                        <td>
                                            <?php foreach (($p['features'] ?? []) as $f): ?>
                                                <span class="feature-tag">
                                                    <?= htmlspecialchars($feature_labels[$f] ?? $f, ENT_QUOTES, 'UTF-8') ?>
                                                </span>
                                            <?php endforeach; ?>
                                        </td>
                                        <td>
                                            <form method="POST" style="display:inline;">
                                                <input type="hidden" name="toggle_verified_id" value="<?= $p['id'] ?>">
                                                <button type="submit" style="background:none; border:none; padding:0; cursor:pointer;">
                                                    <?php if (isset($p['verified']) && $p['verified']): ?>
                                                        <span class="badge badge-verified">✓ ვერიფიცირებული</span>
                                                    <?php else: ?>
                                                        <span class="badge badge-unverified">არავერიფიცირებული</span>
                                                    <?php endif; ?>
                                                </button>
                                            </form>
                                        </td>
                                        <td style="text-align: right;">
                                            <div style="display: flex; gap: 6px; justify-content: flex-end;">
                                                <a class="btn btn-secondary btn-sm" href="?tab=places&amp;edit=<?= (int)$p['id'] ?>">რედაქტირება</a>
                                                <form method="POST" onsubmit="return confirm('დარწმუნებული ხართ, რომ გსურთ წაშლა?');" style="display:inline;">
                                                    <input type="hidden" name="delete_place_id" value="<?= $p['id'] ?>">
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

                <!-- Pagination -->
                <?php if ($total_pages > 1): ?>
                    <div class="pagination">
                        <span class="page-info">გვერდი <?= $page ?> / <?= $total_pages ?> (სულ: <?= $total_filtered ?>)</span>
                        <?php if ($page > 1): ?>
                            <a href="?<?= htmlspecialchars(http_build_query(array_merge($place_filter_query, ['page' => 1])), ENT_QUOTES, 'UTF-8') ?>" class="page-link">&laquo;</a>
                            <a href="?<?= htmlspecialchars(http_build_query(array_merge($place_filter_query, ['page' => $page - 1])), ENT_QUOTES, 'UTF-8') ?>" class="page-link">&lsaquo;</a>
                        <?php endif; ?>
                        
                        <?php
                        $start = max(1, $page - 2);
                        $end = min($total_pages, $page + 2);
                        for ($i = $start; $i <= $end; $i++): ?>
                            <a href="?<?= htmlspecialchars(http_build_query(array_merge($place_filter_query, ['page' => $i])), ENT_QUOTES, 'UTF-8') ?>" class="page-link <?= $i === $page ? 'active' : '' ?>"><?= $i ?></a>
                        <?php endfor; ?>
                        
                        <?php if ($page < $total_pages): ?>
                            <a href="?<?= htmlspecialchars(http_build_query(array_merge($place_filter_query, ['page' => $page + 1])), ENT_QUOTES, 'UTF-8') ?>" class="page-link">&rsaquo;</a>
                            <a href="?<?= htmlspecialchars(http_build_query(array_merge($place_filter_query, ['page' => $total_pages])), ENT_QUOTES, 'UTF-8') ?>" class="page-link">&raquo;</a>
                        <?php endif; ?>
                    </div>
                <?php endif; ?>
            </div>
        <?php endif; ?>

        <!-- TAB: PLACE REQUESTS -->
        
