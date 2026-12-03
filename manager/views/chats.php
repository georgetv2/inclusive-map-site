<?php if ($active_tab === 'chats' || $active_tab === 'chat_messages'): ?>
            <?php
            require_once dirname(__DIR__, 2) . '/image-storage.php';
            // Group chats by request_id
            $grouped_chats = [];
            foreach ($chats as $msg) {
                $req_id = $msg['request_id'] ?? '';
                if (!empty($req_id)) {
                    $grouped_chats[$req_id][] = $msg;
                }
            }

            // Build volunteer requests map for metadata
            $requests_map = [];
            foreach ($volunteer_requests as $r) {
                $requests_map[$r['id']] = $r;
            }

            // Sort request IDs descending to show newest first
            krsort($grouped_chats);
            $total_conversations = count($grouped_chats);
            $total_messages_count = count($chats);
            ?>

            <div class="card">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; margin-bottom: 16px;">
                    <div>
                        <h2 class="card-title" style="margin-bottom: 4px;">💬 ჩატების არქივი (Chat Archive)</h2>
                        <p style="color: var(--text-muted); font-size: 0.95rem; margin: 0;">
                            შშმ პირებსა და მოხალისეებს შორის მიმოწერის სრული არქივი.
                        </p>
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="background: rgba(37, 99, 235, 0.1); color: var(--primary); font-weight: 700; padding: 6px 14px; border-radius: 20px; font-size: 0.82rem;">
                            💬 სულ: <?= $total_conversations ?> საუბარი (<?= $total_messages_count ?> შეტყობინება)
                        </span>
                    </div>
                </div>

                <!-- Controls & Search Toolbar -->
                <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-bottom: 20px; background: #f8fafc; padding: 12px 16px; border-radius: 12px; border: 1px solid var(--border);">
                    <div style="flex: 1; min-width: 240px; position: relative;">
                        <input type="text" id="admin-chat-search" onkeyup="filterAdminChats()" placeholder="🔍 ძებნა (ობიექტი, მომხმარებელი, შეტყობინება, მისია #...)" style="width: 100%; padding: 8px 14px; border-radius: 8px; border: 1px solid var(--border); font-size: 0.88rem; box-sizing: border-box;">
                    </div>
                    <div style="display: flex; gap: 8px;">
                        <button type="button" onclick="expandAllAdminChats()" class="btn" style="background: #e2e8f0; color: #1e293b; padding: 8px 14px; font-size: 0.82rem; font-weight: 700; border-radius: 8px; border: none; cursor: pointer;">
                            📂 ყველა გაშლა
                        </button>
                        <button type="button" onclick="collapseAllAdminChats()" class="btn" style="background: #e2e8f0; color: #1e293b; padding: 8px 14px; font-size: 0.82rem; font-weight: 700; border-radius: 8px; border: none; cursor: pointer;">
                            📁 ყველა აკეცვა
                        </button>
                    </div>
                </div>

                <?php if (empty($grouped_chats)): ?>
                    <div style="text-align: center; padding: 50px 20px; color: var(--text-muted); font-size: 0.95rem; background: #f8fafc; border-radius: 12px; border: 1px dashed var(--border);">
                        💬 ჩატის შეტყობინებები ჯერ არ არის გაგზავნილი.
                    </div>
                <?php else: ?>
                    <div id="admin-chats-list" style="display: flex; flex-direction: column; gap: 16px;">
                        <?php 
                        $cardIndex = 0;
                        foreach ($grouped_chats as $reqId => $msgList): 
                            $cardIndex++;
                            $reqInfo = $requests_map[$reqId] ?? null;
                            $placeTitle = $reqInfo['place_title'] ?? ('მისია #' . $reqId);
                            $meetingPoint = $reqInfo['meeting_point'] ?? '';
                            $requesterName = $reqInfo['user_name'] ?? 'შშმ პირი';
                            $volunteerName = !empty($reqInfo['volunteer_name']) ? $reqInfo['volunteer_name'] : 'არ არის';
                            
                            $status = $reqInfo['status'] ?? 'pending';
                            $statusBadge = '<span style="background: rgba(217, 119, 6, 0.1); color: #d97706; padding: 3px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: 700;">🟡 ძიებაში</span>';
                            if ($status === 'accepted') {
                                $statusBadge = '<span style="background: rgba(37, 99, 235, 0.1); color: #2563eb; padding: 3px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: 700;">🟢 მიღებული</span>';
                            } elseif ($status === 'completed') {
                                $statusBadge = '<span style="background: rgba(22, 163, 74, 0.1); color: #16a34a; padding: 3px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: 700;">⚪ დასრულებული</span>';
                            }
                            
                            // Expand first 2 chat threads by default
                            $isExpanded = $cardIndex <= 2;
                        ?>
                            <div class="admin-chat-card" data-search="<?= htmlspecialchars(strtolower($reqId . ' ' . $placeTitle . ' ' . $requesterName . ' ' . $volunteerName . ' ' . $meetingPoint)) ?>" style="border: 1px solid var(--border); border-radius: 14px; background: var(--card-bg); overflow: hidden; box-shadow: 0 2px 5px rgba(0,0,0,0.03); transition: all 0.2s ease;">
                                <!-- Accordion Header (Clickable) -->
                                <div onclick="toggleAdminChatCard('<?= htmlspecialchars($reqId) ?>')" style="padding: 14px 18px; background: #f8fafc; border-bottom: 1px solid var(--border); cursor: pointer; user-select: none; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
                                    <div style="flex: 1; min-width: 250px;">
                                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                                            <h3 style="margin: 0; font-size: 1rem; color: var(--text); font-weight: 700;">
                                                📍 <?= htmlspecialchars($placeTitle) ?>
                                            </h3>
                                            <?= $statusBadge ?>
                                            <span style="font-size: 0.75rem; color: #94a3b8; font-family: monospace;">#<?= htmlspecialchars($reqId) ?></span>
                                        </div>
                                        <div style="font-size: 0.84rem; color: var(--text-muted);">
                                            🤝 <strong><?= htmlspecialchars($requesterName) ?></strong> (შშმ) ↔ <strong><?= htmlspecialchars($volunteerName) ?></strong> (მოხალისე)
                                        </div>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;" onclick="event.stopPropagation();">
                                        <span class="badge" style="background: rgba(37, 99, 235, 0.1); color: var(--primary); font-weight: 700; font-size: 0.78rem;">
                                            💬 <?= count($msgList) ?> შეტყობინება
                                        </span>
                                        <a href="../export_chat_pdf.php?request_id=<?= urlencode($reqId) ?>" target="_blank" style="background: #0284c7; color: white; border-radius: 6px; padding: 6px 12px; font-weight: 700; text-decoration: none; font-size: 0.78rem; display: inline-flex; align-items: center; gap: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                                            📥 PDF ექსპორტი / სერტიფიკატი
                                        </a>
                                        <button type="button" onclick="toggleAdminChatCard('<?= htmlspecialchars($reqId) ?>')" id="btn-toggle-<?= htmlspecialchars($reqId) ?>" style="background: #e2e8f0; color: #334155; border: none; padding: 6px 12px; border-radius: 6px; font-size: 0.78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                                            <span id="toggle-icon-<?= htmlspecialchars($reqId) ?>"><?= $isExpanded ? '▲' : '▼' ?></span>
                                            <span id="toggle-text-<?= htmlspecialchars($reqId) ?>"><?= $isExpanded ? 'აკეცვა' : 'მიმოწერის ნახვა' ?></span>
                                        </button>
                                    </div>
                                </div>

                                <!-- Accordion Body (Collapsible Messages Thread) -->
                                <div id="admin-chat-body-<?= htmlspecialchars($reqId) ?>" style="padding: 16px; max-height: 420px; overflow-y: auto; display: <?= $isExpanded ? 'flex' : 'none' ?>; flex-direction: column; gap: 10px; background: #fafafa;">
                                    <?php foreach ($msgList as $m): ?>
                                        <?php
                                        $isRequester = ($m['sender_id'] ?? '') === ($reqInfo['requester_id'] ?? '');
                                        $badgeBg = $isRequester ? 'rgba(59, 130, 246, 0.1)' : 'rgba(34, 197, 94, 0.1)';
                                        $badgeColor = $isRequester ? '#2563eb' : '#16a34a';
                                        $roleLabel = $isRequester ? 'შშმ პირი' : 'მოხალისე';
                                        $timeStr = isset($m['timestamp']) ? date('Y-m-d H:i:s', $m['timestamp']) : ($m['date_time'] ?? '');
                                        ?>
                                        <div style="padding: 10px 14px; border-radius: 10px; background: white; border: 1px solid #e2e8f0; box-shadow: 0 1px 2px rgba(0,0,0,0.02);">
                                            <div style="display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 0.78rem;">
                                                <span>
                                                    <strong style="color: <?= $badgeColor ?>;"><?= htmlspecialchars($m['sender_name'] ?? 'მომხმარებელი') ?></strong>
                                                    <span style="font-size: 0.7rem; padding: 2px 6px; border-radius: 4px; background: <?= $badgeBg ?>; color: <?= $badgeColor ?>; font-weight: 700; margin-left: 4px;"><?= $roleLabel ?></span>
                                                </span>
                                                <span style="color: #94a3b8; font-family: monospace;"><?= $timeStr ?></span>
                                            </div>
                                            <?php if (!empty($m['message'])): ?>
                                                <div style="font-size: 0.88rem; color: #1e293b; line-height: 1.4;">
                                                    <?= htmlspecialchars($m['message']) ?>
                                                </div>
                                            <?php endif; ?>
                                            <?php $attachment = imv_chat_attachment_url($m['image_url'] ?? '', (string)($m['sender_id'] ?? '')); ?>
                                            <?php if ($attachment !== ''): ?>
                                                <div style="margin-top: 6px;">
                                                    <a href="<?= htmlspecialchars($attachment) ?>" target="_blank" rel="noopener noreferrer">
                                                        <img src="<?= htmlspecialchars($attachment) ?>" style="max-width: 220px; max-height: 160px; border-radius: 8px; border: 1px solid #cbd5e1; box-shadow: 0 2px 6px rgba(0,0,0,0.08);">
                                                    </a>
                                                </div>
                                            <?php endif; ?>
                                        </div>
                                    <?php endforeach; ?>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            </div>

            <!-- Accordion & Search JavaScript -->
            
        <?php endif; ?>
    </div>

