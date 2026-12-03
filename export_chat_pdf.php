<?php
require_once __DIR__ . '/db_bridge.php';
/**
 * Inclusive Hub - Certified Chat Transcript & PDF Export Generator
 */
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/companion-chat-helper.php';
require_once __DIR__ . '/image-storage.php';

// Verify admin or user authentication
if (empty($_SESSION['user_id']) && empty($_SESSION['logged_in'])) {
    http_response_code(403);
    die("წვდომა უარყოფილია (Access Denied. Please login to manager).");
}

$requestId = is_string($_GET['request_id'] ?? null) ? trim($_GET['request_id']) : '';
if (empty($requestId)) {
    die("შეცდომა: მისიის ID არ არის მითითებული (Request ID missing).");
}

$dataDir = get_data_dir();
$requestsFile = $dataDir . '/volunteer_requests.json';
$chatFile = $dataDir . '/chat_messages.json';

$request = null;
if (MapsStore::supports($requestsFile)) {
    $requests = json_decode(maps_read($requestsFile), true) ?? [];
    foreach ($requests as $r) {
        if (($r['id'] ?? '') === (strpos($requestId,'group:')===0?substr($requestId,6):$requestId)) {
            $request = $r;
            break;
        }
    }
}

$viewer = (string)($_SESSION['user_id'] ?? '');
$admin = !empty($_SESSION['logged_in']) || ($_SESSION['role'] ?? '') === 'admin';
$allowed = false;
if ($request && in_array($request['status'] ?? '', ['accepted', 'confirmed', 'in_progress', 'completed'], true)) {
    if (strpos($requestId, 'group:') === 0) {
        $group = companion_outing_chat_group($request);
        $allowed = in_array($viewer, $group['participant_ids'] ?? [], true);
    } else {
        $allowed = $viewer !== '' && in_array($viewer, [(string)($request['requester_id'] ?? ''), (string)($request['volunteer_id'] ?? '')], true);
    }
}
if (!$admin && !$allowed) {
    http_response_code(403);
    exit('წვდომა უარყოფილია');
}
header('Cache-Control: private, no-store');
header('Referrer-Policy: no-referrer');
$messages = [];
if (MapsStore::supports($chatFile)) {
    $allMessages = json_decode(maps_read($chatFile), true) ?? [];
    foreach ($allMessages as $msg) {
        if (($msg['request_id'] ?? '') === $requestId) {
            $messages[] = $msg;
        }
    }
}

if (!$request && !$messages) { http_response_code(404); exit('ჩატი ვერ მოიძებნა.'); }

usort($messages, function($a, $b) {
    return ($a['timestamp'] ?? 0) - ($b['timestamp'] ?? 0);
});

// Verification Metadata
$certCode = 'IH-CHAT-' . strtoupper(substr(md5($requestId . 'inclusive_hub_salt'), 0, 8)) . '-' . strtoupper(substr(md5(count($messages) . 'salt'), 0, 4));
$rawHashStr = $requestId . '|' . count($messages) . '|' . json_encode($messages);
$sha256Hash = strtoupper(hash('sha256', $rawHashStr));
$generatedDate = date('Y-m-d H:i:s');

$placeTitle = $request['place_title'] ?? ('მისია #' . $requestId);
$meetingPoint = $request['meeting_point'] ?? '';
$requesterName = $request['user_name'] ?? 'უცნობია';
$requesterPhone = $request['user_phone'] ?? '-';
$volunteerName = $request['volunteer_name'] ?? 'არ არის მინიჭებული';
$volunteerPhone = $request['volunteer_phone'] ?? '-';
$requestDate = $request['date_time'] ?? (isset($request['timestamp']) ? date('Y-m-d H:i', $request['timestamp']) : '-');
$status = $request['status'] ?? 'pending';

$statusLabels = [
    'completed' => '✅ შესრულებული',
    'accepted' => '🤝 დადასტურებული',
    'offered' => '🟡 შემოთავაზებული',
    'pending' => '⏳ მოლოდინი'
];
$statusLabelStr = $statusLabels[$status] ?? $status;
?>
<!DOCTYPE html>
<html lang="ka">
<head>
    <meta charset="UTF-8">
    <meta name="referrer" content="no-referrer">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ჩატის ოფიციალური ამონაწერი - <?= htmlspecialchars($placeTitle) ?></title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Fira+GO:wght@400;500;600;700;800&display=swap');

        body {
            font-family: 'Fira GO', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background-color: #f1f5f9;
            color: #1e293b;
            margin: 0;
            padding: 20px;
            font-size: 14px;
            line-height: 1.5;
        }

        .no-print-bar {
            max-width: 850px;
            margin: 0 auto 20px auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #ffffff;
            padding: 12px 20px;
            border-radius: 10px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.08);
        }

        .btn-print {
            background: #0284c7;
            color: white;
            border: none;
            padding: 10px 20px;
            border-radius: 8px;
            font-weight: 700;
            font-size: 0.9rem;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            font-family: inherit;
            box-shadow: 0 2px 6px rgba(2, 132, 199, 0.3);
            transition: background 0.2s;
        }
        .btn-print:hover {
            background: #0369a1;
        }

        .document-page {
            max-width: 850px;
            margin: 0 auto;
            background: #ffffff;
            padding: 40px;
            border-radius: 12px;
            box-shadow: 0 10px 25px rgba(0,0,0,0.05);
            position: relative;
            box-sizing: border-box;
            border: 1px solid #e2e8f0;
        }

        .header-table {
            width: 100%;
            border-collapse: collapse;
            border-bottom: 2px solid #0284c7;
            padding-bottom: 15px;
            margin-bottom: 25px;
        }

        .brand-title {
            font-size: 1.6rem;
            font-weight: 800;
            color: #0284c7;
            margin: 0;
            line-height: 1.2;
        }

        .brand-sub {
            font-size: 0.8rem;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-top: 2px;
        }

        .doc-meta-title {
            text-align: right;
        }
        .doc-meta-title h1 {
            font-size: 1.1rem;
            margin: 0;
            color: #0f172a;
            font-weight: 700;
        }
        .doc-meta-title p {
            font-size: 0.75rem;
            color: #64748b;
            margin: 2px 0 0 0;
        }

        /* Verification Box */
        .verification-box {
            background: #f8fafc;
            border: 1px dashed #cbd5e1;
            border-left: 4px solid #0284c7;
            padding: 12px 16px;
            border-radius: 8px;
            margin-bottom: 25px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 10px;
        }

        .ver-code {
            font-family: monospace;
            font-weight: 700;
            color: #0369a1;
            font-size: 0.9rem;
        }
        .ver-hash {
            font-family: monospace;
            font-size: 0.68rem;
            color: #64748b;
            word-break: break-all;
        }

        /* Info Grid */
        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin-bottom: 25px;
        }
        .info-card {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px 16px;
        }
        .info-card label {
            font-size: 0.72rem;
            text-transform: uppercase;
            color: #64748b;
            font-weight: 700;
            display: block;
            margin-bottom: 4px;
            letter-spacing: 0.4px;
        }
        .info-card div {
            font-size: 0.92rem;
            font-weight: 600;
            color: #0f172a;
        }

        /* Message List */
        .section-header {
            font-size: 1rem;
            font-weight: 700;
            color: #0f172a;
            margin-bottom: 12px;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 6px;
        }

        .msg-thread {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-bottom: 30px;
        }

        .msg-item {
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 10px 14px;
            background: #ffffff;
        }

        .msg-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 0.78rem;
            margin-bottom: 4px;
            padding-bottom: 4px;
            border-bottom: 1px solid #f1f5f9;
        }

        .sender-badge {
            font-weight: 700;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 0.7rem;
            margin-left: 6px;
        }
        .badge-req { background: #dbeafe; color: #1d4ed8; }
        .badge-vol { background: #dcfce7; color: #15803d; }

        .msg-body {
            font-size: 0.9rem;
            color: #334155;
            white-space: pre-wrap;
        }

        .msg-img {
            margin-top: 8px;
            max-width: 250px;
            max-height: 180px;
            border-radius: 6px;
            border: 1px solid #cbd5e1;
        }

        /* Seal & Footer */
        .seal-footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px dashed #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .official-seal {
            border: 2px solid #0284c7;
            border-radius: 50%;
            width: 90px;
            height: 90px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            color: #0284c7;
            font-size: 0.6rem;
            font-weight: 700;
            text-transform: uppercase;
            padding: 4px;
            box-sizing: border-box;
            transform: rotate(-8deg);
            opacity: 0.9;
        }
        .seal-icon {
            font-size: 1.2rem;
            margin-bottom: 2px;
        }

        .sign-text {
            font-size: 0.78rem;
            color: #64748b;
            text-align: right;
        }

        @media print {
            .no-print-bar { display: none !important; }
            body { background: white; padding: 0; }
            .document-page { box-shadow: none; border: none; padding: 20px; }
        }
    </style>
</head>
<body>

    <div class="no-print-bar">
        <div>
            <strong style="color:#0f172a;">📄 ჩატის ოფიციალური ექსპორტი</strong>
            <div style="font-size:0.8rem; color:#64748b;">დააჭირეთ ღილაკს PDF-ად შესანახად ან საბეჭდად</div>
        </div>
        <button class="btn-print" onclick="window.print()">
            🖨️ PDF ექსპორტი / ბეჭდვა
        </button>
    </div>

    <div class="document-page">
        <!-- Header -->
        <table class="header-table">
            <tr>
                <td>
                    <h1 class="brand-title">Inclusive Hub</h1>
                    <div class="brand-sub">ინკლუზიური რუკა • ოფიციალური არქივი</div>
                </td>
                <td class="doc-meta-title">
                    <h1>მიმოწერის ამონაწერი</h1>
                    <p>CERTIFIED CHAT TRANSCRIPT</p>
                </td>
            </tr>
        </table>

        <!-- Verification Seal Box -->
        <div class="verification-box">
            <div>
                <div style="font-size:0.75rem; color:#64748b; font-weight:700;">✓ ავთენტურობის დამოწმების კოდი:</div>
                <div class="ver-code"><?= htmlspecialchars($certCode) ?></div>
            </div>
            <div style="text-align:right;">
                <div style="font-size:0.7rem; color:#64748b;">SHA-256 ციფრული ჰეში (Digital Signature):</div>
                <div class="ver-hash"><?= $sha256Hash ?></div>
                <div style="font-size:0.68rem; color:#94a3b8; margin-top:2px;">გენერირებულია: <?= $generatedDate ?> UTC</div>
            </div>
        </div>

        <!-- Mission Details Grid -->
        <div class="info-grid">
            <div class="info-card">
                <label>📍 მისიის ობიექტი / მისამართი</label>
                <div><?= htmlspecialchars($placeTitle) ?></div>
                <?php if (!empty($meetingPoint)): ?>
                    <div style="font-size:0.8rem; color:#64748b; font-weight:400; margin-top:2px;"><?= htmlspecialchars($meetingPoint) ?></div>
                <?php endif; ?>
            </div>
            <div class="info-card">
                <label>📌 მისიის სტატუსი & თარიღი</label>
                <div><?= $statusLabelStr ?></div>
                <div style="font-size:0.8rem; color:#64748b; font-weight:400; margin-top:2px;"><?= htmlspecialchars($requestDate) ?></div>
            </div>
            <div class="info-card">
                <label>♿ შშმ პირი (მომთხოვნი)</label>
                <div><?= htmlspecialchars($requesterName) ?></div>
                <div style="font-size:0.8rem; color:#0284c7; font-family:monospace; margin-top:2px;">📞 <?= htmlspecialchars($requesterPhone) ?></div>
            </div>
            <div class="info-card">
                <label>🙋‍♂️ მოხალისე / ასისტენტი</label>
                <div><?= htmlspecialchars($volunteerName) ?></div>
                <div style="font-size:0.8rem; color:#16a34a; font-family:monospace; margin-top:2px;">📞 <?= htmlspecialchars($volunteerPhone) ?></div>
            </div>
        </div>

        <!-- Messages Section -->
        <div class="section-header">
            💬 მიმოწერის ისტორია (სულ: <?= count($messages) ?> შეტყობინება)
        </div>

        <?php if (empty($messages)): ?>
            <div style="text-align:center; padding:30px; color:#94a3b8; font-style:italic;">
                ამ მისიაზე მიმოწერის შეტყობინებები არ იძებნება.
            </div>
        <?php else: ?>
            <div class="msg-thread">
                <?php foreach ($messages as $m): ?>
                    <?php
                    $isReq = ($m['sender_id'] ?? '') === ($request['requester_id'] ?? '');
                    $senderName = $m['sender_name'] ?? ($isReq ? $requesterName : $volunteerName);
                    $roleLabel = $isReq ? 'შშმ პირი' : 'მოხალისე';
                    $badgeClass = $isReq ? 'badge-req' : 'badge-vol';
                    $msgTime = isset($m['timestamp']) ? date('Y-m-d H:i:s', $m['timestamp']) : ($m['date_time'] ?? '-');
                    ?>
                    <div class="msg-item">
                        <div class="msg-header">
                            <div>
                                <strong><?= htmlspecialchars($senderName) ?></strong>
                                <span class="sender-badge <?= $badgeClass ?>"><?= $roleLabel ?></span>
                            </div>
                            <div style="color:#94a3b8; font-family:monospace; font-size:0.75rem;">
                                <?= $msgTime ?>
                            </div>
                        </div>
                        <?php if (!empty($m['message'])): ?>
                            <div class="msg-body"><?= htmlspecialchars($m['message']) ?></div>
                        <?php endif; ?>
                        <?php $attachment = imv_chat_attachment_url($m['image_url'] ?? '', (string)($m['sender_id'] ?? '')); ?>
                        <?php if ($attachment !== ''): ?>
                            <div>
                                <img src="<?= htmlspecialchars($attachment) ?>" class="msg-img" alt="Attachment">
                            </div>
                        <?php endif; ?>
                    </div>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>

        <!-- Seal & Signatures Footer -->
        <div class="seal-footer">
            <div class="official-seal">
                <div class="seal-icon">✓</div>
                <div>INCLUSIVE HUB</div>
                <div style="font-size:0.5rem; opacity:0.8;">VERIFIED OFFICIAL</div>
            </div>

            <div class="sign-text">
                <strong>Inclusive Hub Digital Verification System</strong><br>
                დოკუმენტი დამოწმებულია ელექტრონულად ადმინისტრაციის მიერ.<br>
                ვერიფიკაციის კოდი: <code><?= $certCode ?></code>
            </div>
        </div>
    </div>

</body>
</html>
