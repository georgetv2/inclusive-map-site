<?php if ($active_tab === 'categories'): ?>
            <?php
            $categoryUsage = [];
            foreach ($places as $place) {
                $categoryId = (string)($place['category'] ?? '');
                if ($categoryId !== '') $categoryUsage[$categoryId] = ($categoryUsage[$categoryId] ?? 0) + 1;
            }
            $unusedCategoryCount = count(array_filter($categories, static function ($cat) use ($categoryUsage) {
                return empty($categoryUsage[$cat['id'] ?? '']);
            }));
            ?>
            <div class="card">
                <div class="card-header">
                    <h2 class="card-title">კატეგორიები <small style="color:var(--text-muted);font-weight:500;">(<?= count($categories) ?>)</small></h2>
                    <button class="btn btn-primary" onclick="openCatModal()">კატეგორიის დამატება</button>
                </div>
                <?php if ($unusedCategoryCount): ?>
                    <p style="color:var(--text-muted);margin-bottom:14px;font-size:.87rem;">ობიექტების გარეშე დარჩენილი <?= $unusedCategoryCount ?> კატეგორია დამალულია, რათა სია მოკლე იყოს.</p>
                    <button type="button" class="btn btn-secondary btn-sm" style="margin-bottom:18px;" onclick="var rows=document.querySelectorAll('.category-unused');var showing=rows[0].hidden;rows.forEach(function(row){row.hidden=!showing});this.textContent=showing?'გამოუყენებელი კატეგორიების დამალვა':'გამოუყენებელი კატეგორიები (<?= $unusedCategoryCount ?>)';">გამოუყენებელი კატეგორიები (<?= $unusedCategoryCount ?>)</button>
                <?php endif; ?>

                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>ემოჯი</th>
                                <th>ID კოდი</th>
                                <th>სახელწოდება (GE)</th>
                                <th>სახელწოდება (EN)</th>
                                <th>ფერი</th>
                                <th>ობიექტები</th>
                                <th style="text-align: right;">მოქმედება</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($categories)): ?>
                                <tr>
                                    <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 40px 0;">კატეგორიები არ არის დამატებული.</td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($categories as $cat): ?>
                                    <tr class="<?= empty($categoryUsage[$cat['id']]) ? 'category-unused' : '' ?>" <?= empty($categoryUsage[$cat['id']]) ? 'hidden' : '' ?>>
                                        <td style="font-size: 1.5rem;"><?= htmlspecialchars($cat['emoji']) ?></td>
                                        <td><code><?= htmlspecialchars($cat['id']) ?></code></td>
                                        <td><strong><?= htmlspecialchars($cat['nameGE']) ?></strong></td>
                                        <td><?= htmlspecialchars($cat['nameEN']) ?></td>
                                        <td>
                                            <span style="display:inline-block; width:18px; height:18px; border-radius:4px; background:<?= $cat['color'] ?>; vertical-align:middle; margin-right:6px; border: 1px solid rgba(255,255,255,0.1);"></span>
                                            <code><?= htmlspecialchars($cat['color']) ?></code>
                                        </td>
                                        <td><?= (int)($categoryUsage[$cat['id']] ?? 0) ?></td>
                                        <td style="text-align: right;">
                                            <div style="display: flex; gap: 6px; justify-content: flex-end;">
                                                <button class="btn btn-secondary btn-sm" onclick='openCatModal(<?= json_encode($cat, JSON_HEX_APOS | JSON_HEX_QUOT) ?>)'>რედაქტირება</button>
                                                <form method="POST" onsubmit="return confirm('დარწმუნებული ხართ, რომ გსურთ წაშლა?');" style="display:inline;">
                                                    <input type="hidden" name="delete_cat_id" value="<?= htmlspecialchars($cat['id']) ?>">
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

        <!-- TAB: SETTINGS -->
        
