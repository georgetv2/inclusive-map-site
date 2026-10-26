<?php
require_once __DIR__ . '/db_bridge.php';
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/profile-social.php';
require_once __DIR__ . '/app/Support/SiteSettings.php';
header("Content-Type: application/json; charset=utf-8");
header('Cache-Control: private, no-store');
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}
if ($_SERVER['REQUEST_METHOD'] === 'POST' && empty($_SESSION['user_id'])) profile_social_error('Authentication required',401);
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['friend_notifications'])) {
    $viewer = (string)($_SESSION['user_id'] ?? ''); $count = 0; $events = [];
    if ($viewer !== '') {
        try {
            $q = MapsDatabaseConnection::get()->prepare("SELECT COUNT(*) FROM community_profile_friends WHERE (user_a=? OR user_b=?) AND requester_id<>? AND status='pending' AND blocked_a=0 AND blocked_b=0");
            $q->execute([$viewer,$viewer,$viewer]); $count = (int)$q->fetchColumn();
            $q = MapsDatabaseConnection::get()->prepare("SELECT user_a,user_b,status,updated_at FROM community_profile_friends WHERE (user_a=? OR user_b=?) AND blocked_a=0 AND blocked_b=0 AND ((status='pending' AND requester_id<>?) OR (status='accepted' AND requester_id=?)) ORDER BY updated_at DESC LIMIT 50");
            $q->execute([$viewer,$viewer,$viewer,$viewer]);
            foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $row) {
                $events[] = ['key'=>hash('sha256',implode('|',[$row['user_a'],$row['user_b'],$row['status'],$row['updated_at']])),'type'=>$row['status']];
            }
        } catch (PDOException $e) { if ($e->getCode() !== '42S02') error_log('Friend notice unavailable'); }
    }
    echo json_encode(['success'=>true,'incoming'=>$count,'events'=>$events]); exit;
}

$code = trim($_GET['code'] ?? $_GET['id'] ?? ($_SERVER['REQUEST_METHOD'] === 'POST' ? ($_SESSION['user_id'] ?? '') : ''));

if (empty($code)) {
    echo json_encode(["success" => false, "error" => "პროფილის ID ან კოდი სავალდებულოა (Code or ID required)"]);
    exit;
}

// Strip leading u/ or v/ prefix if present
$cleanCode = preg_replace('/^[uvUV]\//', '', $code);

$dataDir = get_data_dir();
$usersFile = $dataDir . '/users.json';

if (!MapsStore::supports($usersFile)) {
    echo json_encode(["success" => false, "error" => "მონაცემთა ბაზა ვერ მოიძებნა"]);
    exit;
}

$users = json_decode(maps_read($usersFile), true) ?? [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') profile_social_post(MapsDatabaseConnection::get(), $users);
if ($_SERVER['REQUEST_METHOD'] !== 'GET') profile_social_error('Method not allowed',405);
$foundUser = null;

foreach ($users as $u) {
    $uId = strval($u['id'] ?? '');
    $uCode = strval($u['user_code'] ?? '');
    $uName = strtolower($u['username'] ?? '');
    if (
        (!empty($uCode) && $uCode === $cleanCode) ||
        ($uId === $code || $uId === $cleanCode) ||
        ($uName === strtolower($cleanCode))
    ) {
        $foundUser = $u;
        break;
    }
}

// Preserve legacy short IDs only if they identify exactly one account.
if (!$foundUser && strlen($cleanCode) >= 4) {
    $matches = array_values(array_filter($users, function ($user) use ($cleanCode) {
        return strpos(strval($user['id'] ?? ''), $cleanCode) === 0;
    }));
    if (count($matches) === 1) $foundUser = $matches[0];
}

if (!$foundUser) {
    echo json_encode(["success" => false, "error" => "პროფილი ვერ მოიძებნა (Profile not found)"]);
    exit;
}

$role = $foundUser['role'] ?? 'requester';
$isOwn = !empty($_SESSION['user_id']) && strval($_SESSION['user_id']) === strval($foundUser['id']);

$userCode = !empty($foundUser['user_code']) ? $foundUser['user_code'] : $foundUser['id'];
$prefix = ($role === 'volunteer') ? 'v/' : 'u/';
$fullCode = $prefix . $userCode;

// One canonical, anonymous review summary for every public view.
require_once __DIR__.'/volunteer-review-service.php';
$reviewSummary=$role==='volunteer'?vr_public(maps_db(),(string)$foundUser['id'],1,'newest',6):['reviews'=>[],'average_rating'=>null,'review_count'=>0];
$reviewsList=$reviewSummary['reviews'];$avgRating=$reviewSummary['average_rating'];$totalReviews=$reviewSummary['review_count'];
require_once __DIR__.'/app/Support/VolunteerTraining.php';
$trainingCompleted=$role==='volunteer'&&MapsVolunteerTraining::progress($foundUser)['completed'];

// Compute total completed missions count
$completedCount = intval($foundUser['completed_missions'] ?? 0);
$requestsFile = $dataDir . '/volunteer_requests.json';
if ($role === 'volunteer' && MapsStore::supports($requestsFile)) {
    $allReqs = json_decode(maps_read($requestsFile), true) ?? [];
    $reqCount = 0;
    foreach ($allReqs as $r) {
        if (($role === 'volunteer' && ($r['volunteer_id'] ?? '') === $foundUser['id']) ||
            ($role === 'requester' && ($r['requester_id'] ?? '') === $foundUser['id'])) {
            if (($r['status'] ?? '') === 'completed') {
                $reqCount++;
            }
        }
    }
    if ($reqCount > $completedCount) {
        $completedCount = $reqCount;
    }
}

$projectsEnabled = (bool)MapsSiteSettings::get('features.projects', true);
$projects = [];
try {
    if ($projectsEnabled) {
    // Projects are already public; never expose pending membership or project chat.
    $query = MapsDatabaseConnection::get()->prepare("SELECT p.id, p.title, p.summary, p.city, p.status, p.photo_path,
        CASE WHEN p.owner_id = ? THEN 1 ELSE 0 END AS is_owner
        FROM community_projects p WHERE p.owner_id = ? OR EXISTS (
            SELECT 1 FROM community_project_members m WHERE m.project_id = p.id AND m.user_id = ? AND m.status = 'approved'
        ) ORDER BY p.created_at DESC LIMIT 200");
    $query->execute([$foundUser['id'], $foundUser['id'], $foundUser['id']]);
    $projects = $query->fetchAll();
    foreach ($projects as &$project) $project['photo_path'] = $project['photo_path'] ?: '/images/default-project.svg';
    unset($project);
    }
} catch (PDOException $exception) {
    // Keep profiles available if the projects module has not been installed.
    if ($exception->getCode() !== '42S02') error_log('Public profile projects unavailable: ' . $exception->getCode());
}

$createdAt = $foundUser['created_at'] ?? null;
if (is_string($createdAt) && !is_numeric($createdAt)) $createdAt = strtotime($createdAt);
$privateCaseCount=0;
if($isOwn){$caseQuery=maps_db()->prepare('SELECT COUNT(*) FROM volunteer_review_cases WHERE user_id=?');$caseQuery->execute([(string)$foundUser['id']]);$privateCaseCount=(int)$caseQuery->fetchColumn();}
$publicProfile = [
    "id" => $foundUser['id'],
    "user_code" => $userCode,
    "full_code" => $fullCode,
    "share_url" => "https://inclusivemap.app/" . $fullCode,
    "username" => filter_var($foundUser['username'] ?? '', FILTER_VALIDATE_EMAIL) ? '' : ($foundUser['username'] ?? ''),
    "full_name" => $foundUser['full_name'] ?? '',
    "role" => $role,
    "avatar" => !empty($foundUser['avatar']) ? $foundUser['avatar'] : '/images/default-avatar.svg',
    "created_at" => $createdAt ? date('Y-m-d', (int)$createdAt) : '',
    "cover_theme" => max(1, min(10, intval($foundUser['cover_theme'] ?? 1))),
    "is_own" => $isOwn,
    "is_public" => true,
    "projects" => $projects,
    "projects_enabled" => $projectsEnabled,
    
    // Bio and info for Volunteer
    "bio" => $foundUser['bio'] ?? '',
    "languages" => $foundUser['languages'] ?? '',
    "transport_type" => $role === 'volunteer' ? ($foundUser['transport_type'] ?? '') : '',
    "availability_schedule" => $role === 'volunteer' ? ($foundUser['availability_schedule'] ?? '') : '',
    
    // Impact stats
    "volunteer_hours" => floatval($foundUser['volunteer_hours'] ?? 0),
    "completed_missions" => $completedCount,
    "avg_rating" => $avgRating,
    "training_completed" => $trainingCompleted,
    "total_reviews" => $totalReviews,
    "private_case_count" => $privateCaseCount,
    "reviews" => $reviewsList
];

$viewer = (string)($_SESSION['user_id'] ?? '');
$publicProfile['social'] = profile_social_snapshot(MapsDatabaseConnection::get(), (string)$foundUser['id'], $viewer, $users);
if ($viewer !== '' && empty($_SESSION['profile_social_csrf'])) $_SESSION['profile_social_csrf'] = bin2hex(random_bytes(24));
echo json_encode(["success" => true, "profile" => $publicProfile, "csrf" => $viewer !== '' ? $_SESSION['profile_social_csrf'] : null]);
