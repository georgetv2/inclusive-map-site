<?php if ($active_tab === 'users' && empty($_GET['user'])):
    $userSearch = is_string($_GET['user_search'] ?? null) ? trim($_GET['user_search']) : '';
    $matchingUsers = array_values($users ?: []);
    if ($userSearch !== '') {
        $matchingUsers = array_values(array_filter($matchingUsers, static function ($user) use ($userSearch) {
            foreach (['full_name', 'username', 'email', 'phone'] as $field) {
                if (mb_stripos((string)($user[$field] ?? ''), $userSearch, 0, 'UTF-8') !== false) {
                    return true;
                }
            }
            return false;
        }));
    }
    $userCount = count($matchingUsers);
    $usersPerPage = 50;
    $userPages = max(1, (int)ceil($userCount / $usersPerPage));
    $requestedUserPage = filter_var($_GET['user_page'] ?? 1, FILTER_VALIDATE_INT);
    $userPage = min($userPages, max(1, (int)$requestedUserPage));
    $pageUsers = array_slice($matchingUsers, ($userPage - 1) * $usersPerPage, $usersPerPage);
    $userPageUrl = static function ($page) use ($userSearch) {
        $params = ['tab' => 'users', 'user_page' => $page];
        if ($userSearch !== '') $params['user_search'] = $userSearch;
        return '?' . http_build_query($params, '', '&amp;');
    };
?>
            <div class="card">
                <h2 class="card-title">👥 მომხმარებლების სრული სია</h2>
                <p style="color: var(--text-muted); margin-bottom: 20px; font-size: 0.95rem;">
                    რეგისტრირებული შშმ პირების (მომთხოვნების) და მოხალისეების სია.
                </p>

                <form method="get" class="manager-user-search" role="search">
                    <input type="hidden" name="tab" value="users">
                    <input type="search" name="user_search" value="<?= htmlspecialchars($userSearch, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>" aria-label="მომხმარებლების ძებნა" placeholder="სახელი, ელფოსტა ან ტელეფონი">
                    <button type="submit" class="btn btn-primary">ძებნა</button>
                    <?php if ($userSearch !== ''): ?><a class="btn btn-secondary" href="?tab=users">გასუფთავება</a><?php endif; ?>
                </form>
                <div class="table-responsive" tabindex="0" role="region" aria-label="მომხმარებლების ცხრილი">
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
                            <?php if (empty($pageUsers)): ?>
                                <tr>
                                    <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 30px;">
                                        მომხმარებლები არ მოიძებნება
                                    </td>
                                </tr>
                            <?php else: ?>
                                <?php foreach ($pageUsers as $u): ?>
                                    <tr>
                                        <td>
                                            <img class="manager-user-avatar" src="<?= htmlspecialchars(trim((string)($u['avatar'] ?? '')) ?: '/images/default-avatar.svg', ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>" width="40" height="40" alt="" loading="lazy" decoding="async">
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
                <nav class="manager-pagination" aria-label="მომხმარებლების გვერდები">
                    <?php if ($userPage > 1): ?><a class="btn btn-secondary" rel="prev" href="<?= $userPageUrl($userPage - 1) ?>">წინა</a><?php endif; ?>
                    <span>გვერდი <?= $userPage ?> / <?= $userPages ?> · სულ <?= $userCount ?></span>
                    <?php if ($userPage < $userPages): ?><a class="btn btn-secondary" rel="next" href="<?= $userPageUrl($userPage + 1) ?>">შემდეგი</a><?php endif; ?>
                </nav>
            </div>
        <?php endif; ?>

        <!-- TAB: REVIEWS -->
        
