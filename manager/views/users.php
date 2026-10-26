<?php if ($active_tab === 'users' && empty($_GET['user'])): ?>
            <div class="card">
                <h2 class="card-title">👥 მომხმარებლების სრული სია</h2>
                <p style="color: var(--text-muted); margin-bottom: 20px; font-size: 0.95rem;">
                    რეგისტრირებული შშმ პირების (მომთხოვნების) და მოხალისეების სია.
                </p>

                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>ავატარი</th>
                                <th>სრული სახელი</th>
                                <th>მომხმარებელი</th>
                                <th>ტელეფონი</th>
                                <th>ასაკი</th>
                                <th>როლი</th>
                                <th style="text-align: right;">მოქმედება</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php if (empty($users)): ?>
                                <tr>
                                    <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 30px;">
                                        მომხმარებლები არ მოიძებნება
                                    </td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($users as $u): ?>
                                    <tr>
                                        <td>
                                            <?php if (!empty($u['avatar'])): ?>
                                                <img src="<?= htmlspecialchars($u['avatar']) ?>" alt="Avatar" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 2.5px solid var(--primary);">
                                            <?php else: ?>
                                                <div style="width: 40px; height: 40px; border-radius: 50%; background: rgba(255,255,255,0.05); display:flex; align-items:center; justify-content:center; border: 1.5px solid var(--border); font-size: 1.1rem;">👤</div>
                                            <?php endif; ?>
                                        </td>
                                        <td style="font-weight: 600; color: var(--text);"><?= htmlspecialchars($u['full_name'] ?? '') ?></td>
                                        <td style="color: var(--text-muted);"><?= htmlspecialchars($u['username'] ?? '') ?></td>
                                        <td style="font-family: monospace; font-size: 0.9rem; color: var(--primary);"><?= htmlspecialchars($u['phone'] ?? '') ?></td>
                                        <td><?= htmlspecialchars($u['age'] ?? '') ?></td>
                                        <td>
                                            <?php if (($u['role'] ?? 'requester') === 'volunteer'): ?>
                                                <span style="background: rgba(34, 197, 94, 0.15); color: #22c55e; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">🙋‍♂️ მოხალისე</span>
                                            <?php elseif (($u['role'] ?? 'requester') === 'admin'): ?>
                                                <span style="background: rgba(147, 51, 234, 0.15); color: #c084fc; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">👑 ადმინი</span>
                                            <?php else: ?>
                                                <span style="background: rgba(59, 130, 246, 0.15); color: #60a5fa; padding: 4px 8px; border-radius: 8px; font-size: 0.8rem; font-weight: 600;">♿ შშმ პირი</span>
                                            <?php endif; ?>
                                        </td>
                                        <td>
                                            <div style="display: flex; justify-content: flex-end; gap: 8px;">
                                                <a class="btn btn-primary btn-sm" href="?tab=users&amp;user=<?= rawurlencode((string)$u['id']) ?>">რედაქტირება</a>
                                                <form method="POST" onsubmit="return confirm('დარწმუნებული ხართ, რომ გსურთ მომხმარებლის წაშლა?');" style="display:inline;">
                                                    <input type="hidden" name="delete_user_id" value="<?= htmlspecialchars($u['id']) ?>">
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

        <!-- TAB: REVIEWS -->
        