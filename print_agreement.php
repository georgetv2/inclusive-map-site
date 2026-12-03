<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/document-access.php';
/**
 * Inclusion Hub - Printable Agreement (ხელშეკრულება) Generator
 */

$code = is_string($_GET['code'] ?? null) ? trim($_GET['code']) : '';
$req_id = is_string($_GET['id'] ?? null) ? trim($_GET['id']) : '';

maps_document_require_access(basename(__FILE__), $req_id);
if (empty($_SESSION['logged_in'])) $code = '';

$request = maps_document_request(maps_db(), $req_id, $code);

if (!$request && empty($_SESSION['logged_in'])) {
    http_response_code(404);
    exit('დოკუმენტი ვერ მოიძებნა. / Document not found.');
}
require_once __DIR__ . '/app/Support/SiteSettings.php';
$siteSettings = MapsSiteSettings::all();
$hubContact = $siteSettings['contact'];
$hubBusiness = $siteSettings['business'];
// Only an authenticated administrator can preview an unsaved draft.
if (empty($_SESSION['logged_in'])) $_GET = [];
else $_GET = array_filter($_GET, 'is_string');
$code = (string)($request['invoice_code'] ?? $code);
// Extract variables with fallbacks from GET query or request object
$companyType = isset($_GET['company_type']) && $_GET['company_type'] !== '' ? htmlspecialchars($_GET['company_type']) : htmlspecialchars((string)($request['company_type'] ?? 'შპს/სს'), ENT_QUOTES, 'UTF-8');
$companyName = isset($_GET['company_name']) && $_GET['company_name'] !== '' ? htmlspecialchars($_GET['company_name']) : htmlspecialchars((string)($request['org_name'] ?? '____________________'), ENT_QUOTES, 'UTF-8');
$companyId   = isset($_GET['company_id']) && $_GET['company_id'] !== '' ? htmlspecialchars($_GET['company_id']) : htmlspecialchars((string)($request['company_id'] ?? '_______________'), ENT_QUOTES, 'UTF-8');
$directorName = isset($_GET['director_name']) && $_GET['director_name'] !== '' ? htmlspecialchars($_GET['director_name']) : htmlspecialchars((string)($request['contact_name'] ?? '_______________________'), ENT_QUOTES, 'UTF-8');
$address     = isset($_GET['address']) && $_GET['address'] !== '' ? htmlspecialchars($_GET['address']) : htmlspecialchars((string)($request['address'] ?? '_______________________'), ENT_QUOTES, 'UTF-8');
$bankName    = isset($_GET['bank_name']) && $_GET['bank_name'] !== '' ? htmlspecialchars($_GET['bank_name']) : htmlspecialchars((string)($request['bank_name'] ?? '_________________'), ENT_QUOTES, 'UTF-8');
$iban        = isset($_GET['iban']) && $_GET['iban'] !== '' ? htmlspecialchars($_GET['iban']) : htmlspecialchars((string)($request['iban'] ?? '__________________________'), ENT_QUOTES, 'UTF-8');
$email       = isset($_GET['email']) && $_GET['email'] !== '' ? htmlspecialchars($_GET['email']) : htmlspecialchars((string)($request['contact_email'] ?? '_____________________'), ENT_QUOTES, 'UTF-8');
$phone       = isset($_GET['phone']) && $_GET['phone'] !== '' ? htmlspecialchars($_GET['phone']) : htmlspecialchars((string)($request['contact_phone'] ?? '____________________'), ENT_QUOTES, 'UTF-8');
$amount      = isset($_GET['amount']) && $_GET['amount'] !== '' ? htmlspecialchars($_GET['amount']) : htmlspecialchars((string)($request['amount'] ?? ($hubBusiness['annual_fee'] ?? 35)), ENT_QUOTES, 'UTF-8');
$invoiceCode = $code !== '' ? $code : ($request['invoice_code'] ?? 'IHM68' . rand(1000, 9999));
$agreementNum = isset($_GET['agreement_num']) && $_GET['agreement_num'] !== '' ? htmlspecialchars($_GET['agreement_num']) : $invoiceCode;

// Date formatting in Georgian
$monthsGE = [
    1 => 'იანვარი', 2 => 'თებერვალი', 3 => 'მარტი', 4 => 'აპრილი', 5 => 'მაისი', 6 => 'ივნისი',
    7 => 'ივლისი', 8 => 'აგვისტო', 9 => 'სექტემბერი', 10 => 'ოქტომბერი', 11 => 'ნოემბერი', 12 => 'დეკემბერი'
];

$timestamp = isset($request['timestamp']) ? $request['timestamp'] : time();
$dayNum = date('j', $timestamp);
$monthNum = (int)date('n', $timestamp);
$yearNum = date('Y', $timestamp);

$formattedDateGE = isset($_GET['date_str']) && $_GET['date_str'] !== '' ? htmlspecialchars($_GET['date_str']) : "„{$dayNum}“ {$monthsGE[$monthNum]} {$yearNum} წ.";

?>
<!DOCTYPE html>
<html lang="ka">
<head>
    <meta charset="UTF-8">
    <meta name="referrer" content="no-referrer">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>თანამშრომლობის შეთანხმება #<?= htmlspecialchars($agreementNum) ?> - <?= htmlspecialchars($companyName) ?></title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Fira+GO:wght@400;500;600;700;800&display=swap');
        
        :root {
            --primary: #00acec;
            --text-dark: #0f172a;
            --text-muted: #475569;
            --border: #cbd5e1;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            font-family: 'Fira GO', Arial, sans-serif;
            color: var(--text-dark);
            background-color: #f1f5f9;
            padding: 30px 15px;
            line-height: 1.6;
            font-size: 0.93rem;
        }

        .paper-card {
            max-width: 850px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.08);
            padding: 50px 60px;
            border: 1px solid var(--border);
            position: relative;
        }

        .doc-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid var(--primary);
            padding-bottom: 20px;
            margin-bottom: 30px;
        }

        .doc-header img {
            max-width: 180px;
            height: auto;
        }

        .header-contacts {
            font-size: 0.8rem;
            color: var(--text-muted);
            text-align: right;
            line-height: 1.5;
        }

        .doc-title {
            text-align: center;
            font-size: 1.35rem;
            font-weight: 800;
            color: var(--text-dark);
            margin-bottom: 20px;
            letter-spacing: -0.3px;
        }

        .doc-meta {
            display: flex;
            justify-content: space-between;
            font-size: 0.9rem;
            font-weight: 700;
            margin-bottom: 25px;
            color: #334155;
        }

        .preamble {
            text-align: justify;
            margin-bottom: 24px;
            line-height: 1.7;
        }

        .article-title {
            font-size: 1rem;
            font-weight: 700;
            color: #1e293b;
            margin-top: 22px;
            margin-bottom: 10px;
        }

        .article-content {
            text-align: justify;
            line-height: 1.65;
            margin-bottom: 12px;
        }

        .article-content p {
            margin-bottom: 8px;
            text-indent: 10px;
        }

        .req-section {
            margin-top: 35px;
            border-top: 2px solid var(--border);
            padding-top: 25px;
            page-break-inside: avoid;
        }

        .req-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            font-size: 0.88rem;
        }

        .req-col h4 {
            font-size: 0.95rem;
            font-weight: 700;
            color: var(--primary);
            margin-bottom: 12px;
            border-bottom: 1px dashed var(--border);
            padding-bottom: 6px;
        }

        .req-table {
            width: 100%;
            border-collapse: collapse;
        }

        .req-table td {
            padding: 4px 0;
            vertical-align: top;
        }

        .req-table td:first-child {
            color: var(--text-muted);
            width: 35%;
        }

        .req-table td:last-child {
            font-weight: 600;
        }

        .signatures-area {
            margin-top: 40px;
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            page-break-inside: avoid;
        }

        .sig-block {
            text-align: left;
        }

        .sig-line {
            margin-top: 45px;
            border-bottom: 1px solid #64748b;
            width: 80%;
            height: 1px;
            margin-bottom: 6px;
        }

        .actions-bar {
            max-width: 850px;
            margin: 0 auto 20px auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #ffffff;
            padding: 14px 20px;
            border-radius: 12px;
            border: 1px solid var(--border);
            box-shadow: 0 4px 12px rgba(0,0,0,0.05);
        }

        .btn-action {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 9px 18px;
            border-radius: 8px;
            font-family: inherit;
            font-size: 0.88rem;
            font-weight: 700;
            cursor: pointer;
            text-decoration: none;
            border: none;
            transition: all 0.2s ease;
        }

        .btn-print {
            background: #2563eb;
            color: #ffffff;
        }
        .btn-print:hover { background: #1d4ed8; }

        .btn-doc {
            background: #10b981;
            color: #ffffff;
        }
        .btn-doc:hover { background: #059669; }

        .btn-invoice {
            background: #f59e0b;
            color: #ffffff;
        }
        .btn-invoice:hover { background: #d97706; }

        @media print {
            body {
                background: none;
                padding: 0;
            }
            .paper-card {
                box-shadow: none;
                border: none;
                padding: 0;
                max-width: 100%;
            }
            .actions-bar {
                display: none !important;
            }
        }
    </style>
</head>
<body>

    <!-- Actions Bar (Screen only) -->
    <div class="actions-bar">
        <div style="font-weight: 700; color: #334155;">
            📄 შეთანხმება #<?= htmlspecialchars($agreementNum) ?>
        </div>
        <div style="display: flex; gap: 10px;">
            <button class="btn-action btn-print" onclick="window.print()">🖨️ ბეჭდვა / PDF</button>
            <button class="btn-action btn-doc" onclick="exportWordDoc()">📄 Word (.doc) ჩამოტვირთვა</button>
            <?php if (!empty($invoiceCode) && !empty($_SESSION['logged_in'])): ?>
                <a href="print_invoice.php?code=<?= urlencode($invoiceCode) ?>" target="_blank" class="btn-action btn-invoice">🧾 ინვოისი</a>
            <?php endif; ?>
        </div>
    </div>

    <!-- Paper Card Container -->
    <div class="paper-card" id="agreement-document">
        
        <!-- Header -->
        <div class="doc-header">
            <div class="logo-section">
                <img src="https://inclusivemap.app/images/logo_maps_light.png" alt="Inclusion Hub Logo" onerror="this.src='../images/logo_maps_light.png'; this.onerror=function(){this.src='../images/logo.png'}">
            </div>
            <div class="header-contacts">
                <strong><?= htmlspecialchars((string)($hubBusiness['organization_name'] ?? '')) ?></strong><br>
                ს/კ: <?= htmlspecialchars((string)($hubBusiness['organization_id'] ?? '')) ?> | <?= htmlspecialchars((string)($hubContact['email'] ?? '')) ?><br>
                ტელ: <?= htmlspecialchars((string)($hubContact['phone_display'] ?? '')) ?> | <?= htmlspecialchars((string)($hubContact['website'] ?? '')) ?>
            </div>
        </div>

        <!-- Title & Meta -->
        <div class="doc-title">თანამშრომლობის შეთანხმება #<?= htmlspecialchars($agreementNum) ?></div>
        <div class="doc-meta">
            <div>ქ. თბილისი</div>
            <div><?= $formattedDateGE ?></div>
        </div>

        <!-- Preamble -->
        <div class="preamble">
            ერთის მხრივ, <strong><?= htmlspecialchars((string)($hubBusiness['organization_name'] ?? '')) ?></strong> (ს/კ: <?= htmlspecialchars((string)($hubBusiness['organization_id'] ?? '')) ?>), წარმოდგენილი მისი დირექტორის გიორგი თავაძის სახით (შემდგომში — <strong>„ინკლუზიური ჰაბი“</strong>), და მეორეს მხრივ, <strong><?= $companyType ?> „<?= $companyName ?>“</strong> (ს/კ: <?= $companyId ?>), წარმოდგენილი მისი დირექტორის <strong><?= $directorName ?></strong> სახით (შემდგომში — <strong>„პარტნიორი“</strong>), ცალ-ცალკე მოხსენიებულნი როგორც „მხარე“, ხოლო ერთობლივად როგორც „მხარეები“, ვდებთ წინამდებარე შეთანხმებას შემდეგზე:
        </div>

        <!-- Articles -->
        <div class="article-title">მუხლი 1. შეთანხმების საგანი</div>
        <div class="article-content">
            <p>1.1. წინამდებარე შეთანხმების საგანს წარმოადგენს მხარეთა თანამშრომლობა შშმ პირთათვის ინკლუზიური და ხელმისაწვდომი გარემოს განვითარების, ცნობიერების ამაღლებისა და სოციალური პასუხისმგებლობის (CSR) გაძლიერების მიზნით.</p>
            <p>1.2. „ინკლუზიური ჰაბი“ უზრუნველყოფს „პარტნიორის“ ობიექტ(ებ)ის განთავსებას, პოპულარიზაციასა და ვერიფიკაციას ციფრულ პლატფორმაზე Inclusive Maps (inclusivemaps.com / inclusivemap.app).</p>
            <p>1.3. „პარტნიორი“ იღებს ვალდებულებას, გაიღოს ყოველწლიური სოციალური შენატანი/მხარდაჭერა „ინკლუზიური ჰაბის“ წესდებით გათვალისწინებული სოციალური და საქველმოქმედო მიზნების განსახორციელებლად.</p>
        </div>

        <div class="article-title">მუხლი 2. მხარეთა უფლება-მოვალეობები</div>
        <div class="article-content">
            <p><strong>2.1. „ინკლუზიური ჰაბი“ იღებს ვალდებულებას:</strong></p>
            <p>2.1.1. განათავსოს „პარტნიორის“ ობიექტი/ფილიალები რუკაზე შესაბამისი ადაპტაციის მაჩვენებლებით;</p>
            <p>2.1.2. ჩართოს „პარტნიორის“ ობიექტი მოხალისე მეგზურების მხარდაჭერის სისტემაში;</p>
            <p>2.1.3. მიანიჭოს „პარტნიორს“ ინკლუზიური ბიზნეს-პარტნიორის სტატუსი და სურვილისამებრ გადასცეს ციფრული სერტიფიკატი;</p>
            <p>2.1.4. უზრუნველყოს მიღებული შენატანის მიზნობრივი გამოყენება შშმ პირთა უფლებების დაცვისა და ინკლუზიური პროექტებისათვის.</p>
            
            <p style="margin-top: 8px;"><strong>2.2. „პარტნიორი“ იღებს ვალდებულებას:</strong></p>
            <p>2.2.1. მიაწოდოს „ინკლუზიურ ჰაბს“ ზუსტი და უტყუარი ინფორმაცია თავისი ობიექტის/ფილიალების ფიზიკური და საინფორმაციო მისაწვდომობის (პანდუსი, საპირფარეშო, პარკინგი და ა.შ.) შესახებ;</p>
            <p>2.2.2. გადაიხადოს ყოველწლიური სოციალური მხარდაჭერის შენატანი <?= htmlspecialchars($amount) ?> ლარის ოდენობით, „ინკლუზიური ჰაბის“ მიერ წარდგენილი ინვოისის საფუძველზე, ინვოისის გაცემიდან 10 (ათი) საბანკო დღის ვადაში.</p>
        </div>

        <div class="article-title">მუხლი 3. ინფორმაციის სიზუსტე და პასუხისმგებლობა</div>
        <div class="article-content">
            <p>3.1. „პარტნიორი“ სრულად არის პასუხისმგებელი მის მიერ მოწოდებული ინფრასტრუქტურული მონაცემების სიზუსტეზე.</p>
            <p>3.2. „ინკლუზიური ჰაბი“ არ აგებს პასუხს მესამე პირთა წინაშე, თუ „პარტნიორის“ მიერ მითითებული ადაპტაციის პირობები არ შეესაბამება რეალობას, თუმცა უფლებამოსილია დროებით შეაჩეროს ობიექტის სტატუსი ხარვეზის აღმოფხვრამდე.</p>
        </div>

        <div class="article-title">მუხლი 4. მოქმედების ვადა და შეწყვეტა</div>
        <div class="article-content">
            <p>4.1. წინამდებარე შეთანხმება ძალაში შედის მხარეთა მიერ ხელმოწერის მომენტიდან და მოქმედებს 1 (ერთი) წლის ვადით.</p>
            <p>4.2. შეთანხმების ვადა ავტომატურად გრძელდება ყოველი მომდევნო 1 (ერთი) წლის ვადით, თუ რომელიმე მხარე ვადის ამოწურვამდე 30 დღით ადრე წერილობით არ განაცხადებს უარს თანამშრომლობის გაგრძელებაზე.</p>
        </div>

        <div class="article-title">მუხლი 5. დაუძლეველი ძალა (ფორს-მაჟორი)</div>
        <div class="article-content">
            <p>5.1. მხარეები თავისუფლდებიან წინამდებარე შეთანხმებით ნაკისრი ვალდებულებების შეუსრულებლობით გამოწვეული პასუხისმგებლობისგან, თუ აღნიშნული გამოწვეულია დაუძლეველი ძალის (ფორს-მაჟორი) მოქმედებით.</p>
            <p>5.2. დაუძლეველ ძალად მიიჩნევა გარემოებები, რომლებიც არ არსებობდნენ შეთანხმების დადებისას და რომელთა დადგომა თუ ზემოქმედება მხარეებს არ შეეძლოთ აეცილებინათ ან გადაელახათ (მათ შორის: სტიქიური უბედურებები, საომარი მოქმედებები, ეპიდემიები, მასშტაბური კიბერშეტევები ან სახელმწიფო ორგანოთა ისეთი გადაწყვეტილებები, რომლებიც შეუძლებელს ხდის პლატფორმის/ხელშეკრულების ფუნქციონირებას).</p>
            <p>5.3. ფორსმაჟორული გარემოებების დადგომის შემთხვევაში, მხარე, რომლისთვისაც შეუძლებელი ხდება ვალდებულებების შესრულება, ვალდებულია გონივრულ ვადაში წერილობით (მათ შორის ელექტრონული ფოსტით) აცნობოს მეორე მხარეს.</p>
        </div>

        <div class="article-title">მუხლი 6. კანონმდებლობა და დავების გადაწყვეტის წესი</div>
        <div class="article-content">
            <p>6.1. წინამდებარე ხელშეკრულება ეფუძნება ქართულ კანონმდებლობას. საკითხები, რომლებიც არ წესრიგდება ამ ხელშეკრულებით, გადაწყდება საქართველოს სამოქალაქო კოდექსით დადგენილი წესით;</p>
            <p>6.2. წინამდებარე ხელშეკრულების არაჯეროვანი შესრულების შემთხვევაში, მხარეები ერთმანეთის წინაშე პასუხს აგებენ მოქმედი კანონმდებლობით დადგენილი წესით;</p>
            <p>6.3. მხარეები ვალდებული არიან მათ შორის წარმოშობილი ნებისმიერი დავა და უთანხმოება მოაგვარონ ურთიერთმოლაპარაკებისა და მორიგების გზით. მორიგების მიუღწევლობის შემთხვევაში დავა გადაწყდება საქართველოს სამოქალაქო საპროცესო კოდექსით დადგენილი წესებით;</p>
            <p>6.4. ხელშეკრულების რომელიმე დებულების ბათილობა არ გამოიწვევს მისი სხვა დებულებების ბათილად ცნობას.</p>
        </div>

        <div class="article-title">მუხლი 7. დასკვნითი დებულებები</div>
        <div class="article-content">
            <p>7.1. წინამდებარე შეთანხმებაში ცვლილებებისა და დამატებების შეტანა დასაშვებია მხარეთა წერილობითი შეთანხმებით.</p>
            <p>7.2. შეთანხმება შედგენილია თანაბარი იურიდიული ძალის მქონე 2 (ორ) ეგზემპლარად, თითოეული მხარისათვის.</p>
            <p>7.3. მხარეები აღიარებენ დოკუმენტზე ელექტრონული ხელმოწერის/კვალიფიციური ელექტრონული შტამპის ან სკანირებული ასლების გაცვლის იურიდიულ ძალას.</p>
        </div>

        <!-- Article 8 & Signatures -->
        <div class="req-section">
            <div class="article-title" style="margin-top: 0;">მუხლი 8. მხარეთა რეკვიზიტები და ხელმოწერები</div>
            <div class="req-grid">
                <!-- Inclusion Hub -->
                <div class="req-col">
                    <h4>„ინკლუზიური ჰაბი“</h4>
                    <table class="req-table">
                        <tr><td>ორგანიზაცია:</td><td><?= htmlspecialchars((string)($hubBusiness['organization_name'] ?? '')) ?></td></tr>
                        <tr><td>ს/კ:</td><td><?= htmlspecialchars((string)($hubBusiness['organization_id'] ?? '')) ?></td></tr>
                        <tr><td>მისამართი:</td><td><?= htmlspecialchars((string)($hubContact['address_ge'] ?? '')) ?></td></tr>
                        <tr><td>ბანკი:</td><td><?= htmlspecialchars((string)($hubBusiness['bank_name'] ?? '')) ?></td></tr>
                        <tr><td>IBAN:</td><td><?= htmlspecialchars((string)($hubBusiness['iban'] ?? '')) ?></td></tr>
                        <tr><td>ელ-ფოსტა:</td><td><?= htmlspecialchars((string)($hubContact['email'] ?? '')) ?></td></tr>
                        <tr><td>ტელეფონი:</td><td><?= htmlspecialchars((string)($hubContact['phone_display'] ?? '')) ?></td></tr>
                    </table>
                    <div class="sig-block">
                        <div class="sig-line"></div>
                        <strong>დირექტორი:</strong> <?= htmlspecialchars((string)($hubBusiness['director_name'] ?? '')) ?>
                    </div>
                </div>

                <!-- Partner -->
                <div class="req-col">
                    <h4>„პარტნიორი“</h4>
                    <table class="req-table">
                        <tr><td>კომპანია:</td><td><?= $companyType ?> „<?= $companyName ?>“</td></tr>
                        <tr><td>ს/კ:</td><td><?= $companyId ?></td></tr>
                        <tr><td>მისამართი:</td><td><?= $address ?></td></tr>
                        <tr><td>ბანკი:</td><td><?= $bankName ?></td></tr>
                        <tr><td>IBAN:</td><td><?= $iban ?></td></tr>
                        <tr><td>ელ-ფოსტა:</td><td><?= $email ?></td></tr>
                        <tr><td>ტელეფონი:</td><td><?= $phone ?></td></tr>
                    </table>
                    <div class="sig-block">
                        <div class="sig-line"></div>
                        <strong>დირექტორი:</strong> <?= $directorName ?>
                    </div>
                </div>
            </div>
        </div>

    </div>

    <script>
        function exportWordDoc() {
            var header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' "+
                "xmlns:w='urn:schemas-microsoft-com:office:word' "+
                "xmlns='http://www.w3.org/TR/REC-html40'>"+
                "<head><meta charset='utf-8'><title>თანამშრომლობის შეთანხმება</title></head><body>";
            var footer = "</body></html>";
            var sourceHTML = header + document.getElementById("agreement-document").innerHTML + footer;
            
            var source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
            var fileDownload = document.createElement("a");
            document.body.appendChild(fileDownload);
            fileDownload.href = source;
            fileDownload.download = 'ხელშეკრულება_<?= preg_replace('/[^a-zA-Z0-9_-]/', '', $agreementNum) ?>.doc';
            fileDownload.click();
            document.body.removeChild(fileDownload);
        }
    </script>
</body>
</html>
