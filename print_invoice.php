<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/document-access.php';
/**
 * Inclusion Hub - Printable Invoice Generator
 */

$code = isset($_GET['code']) && is_string($_GET['code']) ? trim($_GET['code']) : '';
$documentId = isset($_GET['id']) && is_string($_GET['id']) ? trim($_GET['id']) : '';

maps_document_require_access(basename(__FILE__), $documentId);
if (empty($_SESSION['logged_in'])) $code = '';

if ($code === '' && $documentId === '') {
    die("Error: Invoice code is required.");
}

$request = maps_document_request(maps_db(), $documentId, $code);

if (!$request) {
    http_response_code(404);
    die("Error: Invoice not found.");
}

require_once __DIR__ . '/app/Support/SiteSettings.php';
$siteSettings = MapsSiteSettings::all();
$contactEmail = (string)($siteSettings['contact']['email'] ?? 'info@inclusivehub.ge');
$contactPhone = (string)($siteSettings['contact']['phone_display'] ?? '+995 591 49 99 66');
$defaultBankName = (string)($siteSettings['business']['bank_name'] ?? '');
$defaultIban = (string)($siteSettings['business']['iban'] ?? 'GE67TB7947436080100018');

$code = (string)($request['invoice_code'] ?? '');
$orgName = $request['org_name'];
$contactName = $request['contact_name'];
$contactPhone = $request['contact_phone'];
$contactEmail = $request['contact_email'];
$amount = $request['amount'] ?? ($siteSettings['business']['annual_fee'] ?? 35);
$timestamp = $request['timestamp'] ?? time();
$addresses = $request['addresses'] ?? [];
$status = $request['payment_status'] ?? 'pending';
$bankName = !empty($request['bank_name']) ? $request['bank_name'] : $defaultBankName;
$iban = !empty($request['iban']) ? $request['iban'] : $defaultIban;

?>
<!DOCTYPE html>
<html lang="ka">
<head>
    <meta charset="UTF-8">
    <meta name="referrer" content="no-referrer">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Inclusion Hub - ინვოისი #<?= htmlspecialchars($code) ?></title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Fira+GO:wght@400;500;700;800&display=swap');
        
        :root {
            --primary: #00acec;
            --text-dark: #1e293b;
            --text-light: #64748b;
            --border: #e2e8f0;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            font-family: 'Fira GO', sans-serif;
            color: var(--text-dark);
            background-color: #f8fafc;
            padding: 40px 20px;
            line-height: 1.5;
        }

        .invoice-card {
            max-width: 800px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 20px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05);
            padding: 40px;
            border: 1px solid var(--border);
            position: relative;
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid var(--border);
            padding-bottom: 25px;
            margin-bottom: 30px;
        }

        .logo-section img {
            max-width: 180px;
            height: auto;
            margin-bottom: 10px;
        }

        .company-details {
            font-size: 0.8rem;
            color: var(--text-light);
            text-align: right;
            line-height: 1.6;
        }

        .invoice-title {
            font-size: 1.6rem;
            font-weight: 800;
            color: var(--primary);
            margin-bottom: 5px;
        }

        .details-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 40px;
        }

        .bill-to, .invoice-info {
            background: #f8fafc;
            border-radius: 12px;
            padding: 20px;
            border: 1px solid var(--border);
        }

        .section-title {
            font-size: 0.9rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: var(--text-light);
            margin-bottom: 12px;
            border-bottom: 1px solid var(--border);
            padding-bottom: 6px;
        }

        .details-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.85rem;
        }

        .details-table td {
            padding: 5px 0;
        }

        .details-table td:first-child {
            color: var(--text-light);
            width: 40%;
        }

        .details-table td:last-child {
            font-weight: 600;
        }

        .items-section {
            margin-bottom: 40px;
        }

        .items-title {
            font-size: 1rem;
            font-weight: 700;
            margin-bottom: 15px;
            color: var(--text-dark);
        }

        .items-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.88rem;
        }

        .items-table th, .items-table td {
            border: 1px solid var(--border);
            padding: 12px 15px;
            text-align: left;
        }

        .items-table th {
            background-color: #f1f5f9;
            font-weight: 700;
            color: var(--text-dark);
        }

        .items-table td {
            vertical-align: top;
        }

        .bank-payment-section {
            display: grid;
            grid-template-columns: 1.3fr 1fr;
            gap: 30px;
            margin-top: 30px;
        }

        .bank-details {
            border: 1px solid var(--border);
            border-radius: 16px;
            padding: 20px;
            background: #fffdf5;
            border-color: #fef08a;
        }

        .bank-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.85rem;
        }

        .bank-table td {
            padding: 6px 0;
            border-bottom: 1px dashed rgba(0, 0, 0, 0.05);
        }

        .bank-table tr:last-child td {
            border-bottom: none;
        }

        .bank-table td:first-child {
            color: var(--text-light);
            width: 35%;
        }

        .bank-table td:last-child {
            font-weight: 700;
        }

        .total-amount-box {
            background: rgba(34, 197, 94, 0.08);
            border: 1px solid rgba(34, 197, 94, 0.15);
            border-radius: 16px;
            padding: 25px;
            text-align: right;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: flex-end;
        }

        .total-label {
            font-size: 0.9rem;
            color: var(--text-dark);
            margin-bottom: 5px;
        }

        .total-val {
            font-size: 1.8rem;
            font-weight: 800;
            color: #16a34a;
        }

        .footer {
            margin-top: 50px;
            text-align: center;
            font-size: 0.8rem;
            color: var(--text-light);
            border-top: 1px solid var(--border);
            padding-top: 20px;
        }

        .btn-print-action {
            display: block;
            width: fit-content;
            margin: 20px auto 0 auto;
            background: #2563eb;
            color: white;
            border: none;
            padding: 12px 30px;
            border-radius: 10px;
            font-size: 0.95rem;
            font-weight: 700;
            cursor: pointer;
            text-decoration: none;
            box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
            transition: all 0.2s;
            font-family: 'Fira GO', sans-serif;
        }

        .btn-print-action:hover {
            background: #1d4ed8;
        }

        @media print {
            body {
                background: #ffffff;
                padding: 0;
            }
            .invoice-card {
                box-shadow: none;
                border: none;
                padding: 0;
            }
            .btn-print-action {
                display: none;
            }
        }
    </style>
</head>
<body>

    <div class="invoice-card">
        <!-- Header -->
        <div class="header">
            <div class="logo-section">
                <img src="https://inclusivemap.app/images/logo_email.png" alt="Inclusion Hub Logo">
                <h1 style="display: none;">Inclusion Hub</h1>
            </div>
            <div class="company-details">
                <p><strong>ინკლუზიური საერთაშორისო ჰაბი</strong></p>
                <p>ელ-ფოსტა: <?= htmlspecialchars($contactEmail) ?></p>
                <p>ვებ-გვერდი: www.inclusivehub.ge</p>
                <p>ტელეფონი: <?= htmlspecialchars($contactPhone) ?></p>
            </div>
        </div>

        <!-- Details Grid -->
        <div class="details-grid">
            <div class="bill-to">
                <h4 class="section-title">დამკვეთი (მყიდველი)</h4>
                <table class="details-table">
                    <tr>
                        <td>ორგანიზაცია:</td>
                        <td><?= htmlspecialchars($orgName) ?></td>
                    </tr>
                    <tr>
                        <td>საკონტაქტო:</td>
                        <td><?= htmlspecialchars($contactName) ?></td>
                    </tr>
                    <tr>
                        <td>ტელეფონი:</td>
                        <td><?= htmlspecialchars($contactPhone) ?></td>
                    </tr>
                    <tr>
                        <td>ელ-ფოსტა:</td>
                        <td><?= htmlspecialchars($contactEmail) ?></td>
                    </tr>
                </table>
            </div>
            <div class="invoice-info">
                <h4 class="section-title">ინვოისის მონაცემები</h4>
                <table class="details-table">
                    <tr>
                        <td>ინვოისის ნომერი:</td>
                        <td style="color: var(--primary); font-family: monospace; font-size: 1rem;"><?= htmlspecialchars($code) ?></td>
                    </tr>
                    <tr>
                        <td>თარიღი:</td>
                        <td><?= date('Y-m-d H:i', $timestamp) ?></td>
                    </tr>
                    <tr>
                        <td>აქტივაციის პერიოდი:</td>
                        <td style="font-size: 0.82rem; font-weight: 700;"><?= date('d.m.Y', strtotime('+1 day', $timestamp)) ?> - <?= date('d.m.Y', strtotime('+1 year +1 day', $timestamp)) ?></td>
                    </tr>
                    <tr>
                        <td>სტატუსი:</td>
                        <td>
                            <?php if ($status === 'paid'): ?>
                                <span style="color: #16a34a;">✓ გადახდილი (Paid)</span>
                            <?php else: ?>
                                <span style="color: #ca8a04;">გადასახდელი (Pending)</span>
                            <?php endif; ?>
                        </td>
                    </tr>
                </table>
            </div>
        </div>

        <!-- Items Section -->
        <div class="items-section">
            <h4 class="items-title">განთავსებული ფილიალების რეესტრი (<?= count($addresses) ?> მისამართი)</h4>
            <table class="items-table">
                <thead>
                    <tr>
                        <th style="width: 80px;">#</th>
                        <th>ფილიალი (სახელი GE / EN)</th>
                        <th>მისამართი და კოორდინატები</th>
                        <th>კატეგორია</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($addresses as $idx => $addr): ?>
                        <tr>
                            <td><?= $idx + 1 ?></td>
                            <td>
                                <strong><?= htmlspecialchars($addr['titleGE']) ?></strong><br>
                                <span style="color: var(--text-light); font-size: 0.8rem;"><?= htmlspecialchars($addr['titleEN']) ?></span>
                            </td>
                            <td>
                                <?= htmlspecialchars($addr['addressGE']) ?><br>
                                <span style="font-family: monospace; font-size: 0.78rem; color: var(--text-light);"><?= $addr['lat'] ?>, <?= $addr['lng'] ?></span>
                            </td>
                            <td>
                                <?= htmlspecialchars($addr['category'] === 'other' ? 'სხვა (Other)' : $addr['category']) ?>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>

        <!-- Bank & Payment Section -->
        <div class="bank-payment-section">
            <div class="bank-details">
                <h4 class="section-title" style="color: #a16207; border-color: #fef08a;">საბანკო რეკვიზიტები</h4>
                <table class="bank-table">
                    <tr>
                        <td>მიმღები ბანკი:</td>
                        <td><?= htmlspecialchars($bankName) ?></td>
                    </tr>
                    <tr>
                        <td>ბანკის კოდი:</td>
                        <td>TBCBGE22</td>
                    </tr>
                    <tr>
                        <td>მიმღების ანგარიში:</td>
                        <td style="font-family: monospace; letter-spacing: 0.3px; font-size: 0.88rem;"><?= htmlspecialchars($iban) ?></td>
                    </tr>
                    <tr>
                        <td>მიმღები:</td>
                        <td>ინკლუზიური საერთაშორისო ჰაბი</td>
                    </tr>
                    <tr style="background: rgba(234, 179, 8, 0.1); outline: 1px solid rgba(234, 179, 8, 0.2);">
                        <td style="color: #a16207; font-weight: bold; padding: 6px;">დანიშნულება (კოდი):</td>
                        <td style="color: #a16207; font-family: monospace; font-size: 0.95rem; padding: 6px;">ინკლუზიური ბიზნეს-პარტნიორის წლიური მხარდაჭერა <?= htmlspecialchars($code) ?></td>
                    </tr>
                </table>
            </div>
            <div class="total-amount-box">
                <span class="total-label">წლიური საფასური</span>
                <span class="total-val"><?= number_format($amount, 2) ?> GEL / წელი</span>
            </div>
        </div>

        <!-- Footer -->
        <div class="footer">
            <p>გმადლობთ თანამშრომლობისთვის! გადახდილი სიმბოლური თანხა სრულად მოხმარდება ორგანიზაციის მიზნებს.</p>
            <p style="margin-top: 5px; font-size: 0.72rem; color: #94a3b8;">Inclusion Hub - ინკლუზიური რუკის ადმინისტრირება</p>
        </div>
    </div>

    <!-- Print Button (visible on screen only) -->
    <button class="btn-print-action" onclick="window.print()">📥 ინვოისის ბეჭდვა / PDF შენახვა</button>

    <script>
        // Trigger print automatically on page load after a slight delay
        window.onload = function() {
            setTimeout(function() {
                window.print();
            }, 800);
        };
    </script>
</body>
</html>
