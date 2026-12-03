<?php
declare(strict_types=1);
ini_set('display_errors', '0');
require_once __DIR__ . '/session_helper.php';
require_once __DIR__ . '/incremental-feed.php';
require_once __DIR__ . '/app/Database/Connection.php';
require_once __DIR__ . '/project-workspace.php';
require_once __DIR__ . '/image-storage.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function projects_reply(array $data, int $code = 200): void {
    global $db;
    if(isset($db)&&$db instanceof PDO&&$db->inTransaction()){if($code<400)$db->commit();else $db->rollBack();}
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function projects_is_public_photo(mixed $url): bool {
    return is_string($url) && preg_match(
        '#\A(?:/|https://images\.inclusivemap\.app/)uploads/project-photos/[a-f0-9]{24}(?:-(?:result-)?[a-f0-9]{12})?\.(?:webp|jpg)\z#', $url
    ) === 1;
}

function projects_public_cover(mixed $url): string {
    return projects_is_public_photo($url) ? $url : '/images/default-project.svg';
}

function projects_filter_result_photos(array &$project): void {
    $photos = $project['workspace']['result_photos'] ?? [];
    if (isset($project['workspace']['result_photos'])) {
        $project['workspace']['result_photos'] = is_array($photos)
            ? array_values(array_filter($photos, 'projects_is_public_photo')) : [];
    }
}

function projects_public_avatar(mixed $url): string {
    if (!is_string($url)) return '/images/default-avatar.svg';
    $avatar = imv_owned_avatar_object($url);
    if ($avatar !== null) return $avatar['remote'] ? $url : '/' . $avatar['key'];
    if (strlen($url) <= 2048 && preg_match('#\Ahttps://lh3\.googleusercontent\.com/[A-Za-z0-9_/=.-]+\z#', $url)) return $url;
    return '/images/default-avatar.svg';
}

maps_security_enforce_json_budget('web-projects', 150, 4800, (string)($_SESSION['user_id'] ?? ''));
require_once __DIR__ . '/app/Support/SiteSettings.php';
if (!MapsSiteSettings::get('features.projects', true)) {
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') projects_reply(['success'=>false,'disabled'=>true,'error'=>'პროექტების ფუნქცია გამორთულია.'], 403);
    if (!empty($_GET['id'])) projects_reply(['success'=>false,'disabled'=>true,'error'=>'Not Found'], 404);
    projects_reply(['success'=>true,'disabled'=>true,'projects'=>[],'items'=>[],'order'=>[],'removed'=>[],'reset'=>true,'token'=>'projects-disabled','has_more'=>false,'my_ids'=>[],'events'=>[],'unread_count'=>0]);
}

function projects_text($value, ?int $limit = null): string {
    if (!is_string($value)) projects_reply(['success'=>false,'error'=>'ტექსტის ფორმატი არასწორია.'],422);
    $text = trim($value);
    $text = preg_replace('/[\x00-\x1F\x7F]/u', ' ', $text) ?? '';
    return mb_substr($text, 0, $limit, 'UTF-8');
}

function projects_schema(PDO $db): void {
    $db->exec("CREATE TABLE IF NOT EXISTS community_projects (
        id VARCHAR(32) PRIMARY KEY,
        owner_id VARCHAR(128) NOT NULL,
        owner_name VARCHAR(160) NOT NULL,
        title VARCHAR(140) NOT NULL,
        summary TEXT NOT NULL,
        city VARCHAR(100) NOT NULL,
        venue VARCHAR(180) NOT NULL DEFAULT '',
        lat DECIMAL(10,7) NULL,
        lng DECIMAL(10,7) NULL,
        starts_on DATE NULL,
        roles_json TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'open',
        result_text TEXT NULL,
        photo_path VARCHAR(255) NOT NULL DEFAULT '',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_status_created (status, created_at),
        INDEX idx_owner (owner_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $db->exec("CREATE TABLE IF NOT EXISTS community_project_members (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        project_id VARCHAR(32) NOT NULL,
        user_id VARCHAR(128) NOT NULL,
        display_name VARCHAR(160) NOT NULL,
        role_label VARCHAR(100) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_project_user (project_id, user_id),
        INDEX idx_user (user_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    $db->exec("CREATE TABLE IF NOT EXISTS community_project_messages (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        project_id VARCHAR(32) NOT NULL,
        user_id VARCHAR(128) NOT NULL,
        display_name VARCHAR(160) NOT NULL,
        body VARCHAR(2000) NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_project_time (project_id, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    projects_updates_schema($db);
}

function projects_updates_schema(PDO $db): void {
    if ($db->query("SHOW TABLES LIKE 'community_project_updates'")->fetchColumn()) return;
    $db->exec("CREATE TABLE IF NOT EXISTS community_project_updates (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        project_id VARCHAR(32) NOT NULL,
        author_id VARCHAR(128) NOT NULL,
        author_name VARCHAR(160) NOT NULL,
        title VARCHAR(140) NOT NULL,
        body TEXT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_project_updates (project_id, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}

function projects_photo_schema(PDO $db): void {
    if ($db->query("SHOW COLUMNS FROM community_projects LIKE 'photo_path'")->fetchColumn()) return;
    $db->exec("ALTER TABLE community_projects ADD COLUMN photo_path VARCHAR(255) NOT NULL DEFAULT '' AFTER result_text");
}

function projects_store_photo(array $upload, string $id): string {
    $error = (int)($upload['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($error === UPLOAD_ERR_NO_FILE) return '';
    if ($error !== UPLOAD_ERR_OK || !is_uploaded_file((string)($upload['tmp_name'] ?? ''))) {
        throw new InvalidArgumentException('ფოტოს ატვირთვა ვერ მოხერხდა.');
    }
    if ((int)($upload['size'] ?? 0) < 1 || (int)$upload['size'] > 5 * 1024 * 1024) {
        throw new InvalidArgumentException('ფოტო უნდა იყოს მაქსიმუმ 5 MB.');
    }
    $info = @getimagesize($upload['tmp_name']);
    $width = (int)($info[0] ?? 0);
    $height = (int)($info[1] ?? 0);
    $mime = (string)($info['mime'] ?? '');
    if ($width < 1 || $height < 1 || $width * $height > 12000000 || !in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
        throw new InvalidArgumentException('აირჩიეთ JPG, PNG ან WebP ფოტო, მაქსიმუმ 12 მეგაპიქსელი.');
    }
    $load = ['image/jpeg' => 'imagecreatefromjpeg', 'image/png' => 'imagecreatefrompng', 'image/webp' => 'imagecreatefromwebp'][$mime];
    if (!function_exists($load) || !function_exists('imagecreatetruecolor')) throw new RuntimeException('Image processing is unavailable.');
    $source = @$load($upload['tmp_name']);
    if (!$source) throw new InvalidArgumentException('ფოტო ვერ წაიკითხა სერვერმა.');
    try {
        if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
            $exif = @exif_read_data($upload['tmp_name']);
            $angle = [3 => 180, 6 => -90, 8 => 90][(int)($exif['Orientation'] ?? 1)] ?? 0;
            if ($angle) {
                $rotated = imagerotate($source, $angle, 0);
                if ($rotated) { imagedestroy($source); $source = $rotated; }
            }
        }
        $width = imagesx($source);
        $height = imagesy($source);
        $scale = min(1, 1600 / max($width, $height));
        $newWidth = max(1, (int)round($width * $scale));
        $newHeight = max(1, (int)round($height * $scale));
        $canvas = imagecreatetruecolor($newWidth, $newHeight);
        imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
        $directory = __DIR__ . '/uploads/project-photos';
        if (!is_dir($directory) && !@mkdir($directory, 0755, true)) throw new RuntimeException('Photo directory is unavailable.');
        $extension = function_exists('imagewebp') ? 'webp' : 'jpg';
        $path = $directory . '/' . $id . '.' . $extension;
        $saved = $extension === 'webp' ? imagewebp($canvas, $path, 80) : imagejpeg($canvas, $path, 82);
        imagedestroy($canvas);
        if (!$saved) throw new RuntimeException('Photo could not be saved.');
        if (imv_image_storage_config()) {
            try { return imv_store_public_image('uploads/project-photos/' . $id . '.' . $extension, (string)file_get_contents($path)); }
            finally { @unlink($path); }
        }
        return '/uploads/project-photos/' . $id . '.' . $extension;
    } finally {
        imagedestroy($source);
    }
}

function projects_events_schema(PDO $db): void {
    if ($db->query("SHOW TABLES LIKE 'community_project_events'")->fetchColumn()) return;
    $db->exec("CREATE TABLE IF NOT EXISTS community_project_events (
        id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        project_id VARCHAR(32) NOT NULL,
        recipient_id VARCHAR(128) NOT NULL,
        kind VARCHAR(32) NOT NULL,
        title VARCHAR(180) NOT NULL,
        body VARCHAR(255) NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        read_at DATETIME NULL,
        INDEX idx_recipient_unread (recipient_id, read_at, id),
        INDEX idx_project_recipient (project_id, recipient_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}

function projects_notify(PDO $db, string $id, array $recipients, string $kind, string $title, string $body): void {
    if (!$recipients) return;
    try {
        projects_events_schema($db);
        $statement = $db->prepare('INSERT INTO community_project_events (project_id, recipient_id, kind, title, body) VALUES (?, ?, ?, ?, ?)');
        $title = projects_text($title, 180);
        $body = projects_text($body, 255);
        foreach (array_unique($recipients) as $recipient) {
            if ($recipient === '') continue;
            $statement->execute([$id, $recipient, $kind, $title, $body]);
            if ($kind === 'join_approved') {
                $eventId = $db->lastInsertId();
                imv_notice_add($db, $recipient, 'project_join_approved', $title, $body, 'project', $id, 'project:event:'.$eventId);
            }
        }
    } catch (Throwable $error) {
        if ($kind === 'join_approved') throw $error;
        error_log('Community project notification: ' . $error->getMessage());
    }
}

function projects_team_ids(PDO $db, string $id, string $exclude): array {
    $query = $db->prepare("SELECT user_id FROM community_project_members WHERE project_id = ? AND status = 'approved' AND user_id <> ?");
    $query->execute([$id, $exclude]);
    return $query->fetchAll(PDO::FETCH_COLUMN);
}

try {
    $userId = (string)($_SESSION['user_id'] ?? '');
    $userName = projects_text($_SESSION['full_name'] ?? $_SESSION['username'] ?? 'მომხმარებელი', 160);
    if ($userId !== '' && empty($_SESSION['projects_csrf'])) $_SESSION['projects_csrf'] = bin2hex(random_bytes(24));
    $csrf = $userId !== '' ? (string)$_SESSION['projects_csrf'] : '';
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'GET' && isset($_GET['events']) && $userId === '') projects_reply(['success' => true, 'events' => [], 'unread_count' => 0]);
    $db = MapsDatabaseConnection::get();
    $schemaExists = (bool)$db->query("SHOW TABLES LIKE 'community_projects'")->fetchColumn();
    if (!$schemaExists && $method === 'GET') projects_reply(['success' => true, 'projects' => [], 'my_ids' => [], 'user_id' => $userId, 'events' => [], 'unread_count' => 0, 'csrf' => $csrf]);
    pw_schema($db);
    if ($method === 'GET') {
        if (isset($_GET['events'])) {
            projects_events_schema($db);
            $count = $db->prepare('SELECT COUNT(*) FROM community_project_events WHERE recipient_id = ? AND read_at IS NULL');
            $count->execute([$userId]);
            $events = $db->prepare('SELECT id, project_id, kind, title, body, created_at FROM community_project_events WHERE recipient_id = ? AND read_at IS NULL ORDER BY id DESC LIMIT 30');
            $events->execute([$userId]);
            projects_reply(['success' => true, 'events' => $events->fetchAll(), 'unread_count' => (int)$count->fetchColumn(), 'csrf' => $csrf]);
        }
        projects_photo_schema($db);
        if(isset($_GET['places'])){
            $term=projects_text($_GET['q']??'',100);$items=[];
            if(mb_strlen($term)>=2){$q=$db->prepare("SELECT id,payload FROM places WHERE active=1 AND payload LIKE ? ESCAPE '!' LIMIT 10");$q->execute(['%'.str_replace(['!','%','_'],['!!','!%','!_'],$term).'%']);foreach($q as $row){$v=json_decode($row['payload'],true)?:[];$items[]=['id'=>(int)$row['id'],'title'=>$v['titleGE']??$v['titleEN']??('ობიექტი #'.$row['id']),'lat'=>$v['lat']??null,'lng'=>$v['lng']??null,'address'=>$v['addressGE']??''];}}
            projects_reply(['success'=>true,'places'=>$items]);
        }
        $id = projects_text($_GET['id'] ?? '');
        if (strlen($id) > 32) projects_reply(['success'=>false,'error'=>'პროექტი ვერ მოიძებნა.'],404);
        if ($id !== '') {
            $query = $db->prepare('SELECT p.*, u.payload AS owner_profile FROM community_projects p LEFT JOIN users u ON u.id = p.owner_id WHERE p.id = ?');
            $query->execute([$id]);
            $project = $query->fetch();
            if (!$project) projects_reply(['success' => false, 'error' => 'პროექტი ვერ მოიძებნა.'], 404);
            $ownerProfile = json_decode($project['owner_profile'] ?? '', true) ?: [];
            $project['owner_avatar'] = projects_public_avatar($ownerProfile['avatar'] ?? null);
            $project['owner_profile_code'] = (($ownerProfile['role'] ?? '') === 'volunteer' ? 'v/' : 'u/') . (($ownerProfile['user_code'] ?? '') ?: $project['owner_id']);
            unset($project['owner_profile']);
            $project['photo_path'] = projects_public_cover($project['photo_path'] ?? null);
            $project['roles'] = json_decode($project['roles_json'] ?? '[]', true) ?: [];
            unset($project['roles_json']);
            $members = $db->prepare("SELECT m.user_id, m.display_name, m.role_label, m.status, m.created_at, u.payload AS member_profile FROM community_project_members m LEFT JOIN users u ON u.id = m.user_id WHERE m.project_id = ? AND m.status = 'approved' AND m.user_id <> ? ORDER BY m.created_at, m.user_id");
            $members->execute([$id, $project['owner_id']]);
            $project['members'] = $members->fetchAll();
            foreach ($project['members'] as &$member) {
                $memberProfile = json_decode($member['member_profile'] ?? '', true) ?: [];
                $member['avatar'] = projects_public_avatar($memberProfile['avatar'] ?? null);
                unset($member['member_profile']);
            }
            unset($member);
            $isOwner = $userId !== '' && $project['owner_id'] === $userId;
            $myStatus = '';
            if ($userId !== '') {
                $mine = $db->prepare('SELECT status FROM community_project_members WHERE project_id = ? AND user_id = ?');
                $mine->execute([$id, $userId]);
                $myStatus = (string)($mine->fetchColumn() ?: '');
            }
            $project['my_status'] = $isOwner ? 'owner' : $myStatus;
            $team=$isOwner||$myStatus==='approved';
            if($team)$project['owner_user_id']=$project['owner_id'];
            else foreach($project['members'] as &$publicMember)unset($publicMember['user_id']);
            unset($publicMember);
            pw_attach($db,$project,$team);
            projects_filter_result_photos($project);
            unset($project['owner_id']);
            if ($isOwner) {
                $pending = $db->prepare("SELECT user_id, display_name, role_label, created_at FROM community_project_members WHERE project_id = ? AND status = 'pending' ORDER BY created_at");
                $pending->execute([$id]);
                $project['pending'] = $pending->fetchAll();
            }
            if ($isOwner || $myStatus === 'approved') {
                $messages = $db->prepare('SELECT id, user_id, display_name, body, created_at FROM community_project_messages WHERE project_id = ? ORDER BY id DESC LIMIT 80');
                $messages->execute([$id]);
                $project['messages'] = array_reverse($messages->fetchAll());
            }
            $project['updates'] = [];
            if ($db->query("SHOW TABLES LIKE 'community_project_updates'")->fetchColumn()) {
                $updates = $db->prepare('SELECT id, author_name, title, body, created_at FROM community_project_updates WHERE project_id = ? ORDER BY id DESC LIMIT 40');
                $updates->execute([$id]);
                $project['updates'] = $updates->fetchAll();
            }
            if (!empty($_GET['delta'])) { $feed=incremental_feed([$project],'project-detail:'.$id);$feed['project']=$feed['items'][0]??null;$feed['csrf']=$csrf;unset($feed['items'],$feed['order']);projects_reply($feed); }
            projects_reply(['success' => true, 'project' => $project, 'csrf' => $csrf]);
        }
        $paged=!empty($_GET['paged']);$mapFeed=!empty($_GET['map']);$where=[];$params=[];$tab=(string)($_GET['tab']??'all');$term=projects_text($_GET['q']??'',140);
        if($paged){
            if($tab==='mine'){$where[]="(p.owner_id=? OR EXISTS(SELECT 1 FROM community_project_members m WHERE m.project_id=p.id AND m.user_id=? AND m.status IN ('pending','approved')))";$params[]=$userId;$params[]=$userId;}
            else $where[]=$tab==='completed'?"p.status='completed'":"p.status IN ('open','active')";
            if($term!==''){$where[]="CONCAT_WS(' ',p.title,p.summary,p.city,p.venue) LIKE ?";$params[]='%'.str_replace(['!','%','_'],['!!','!%','!_'],$term).'%';$where[count($where)-1].=" ESCAPE '!'";}
        }
        if($mapFeed){$where[]="p.status <> 'cancelled'";$bounds=array_map('floatval',explode(',',(string)($_GET['bbox']??'')));if(count($bounds)!==4||$bounds[0]>$bounds[2]||$bounds[1]>$bounds[3])projects_reply(['success'=>false,'error'=>'Invalid bounds'],422);$where[]='p.lng BETWEEN ? AND ? AND p.lat BETWEEN ? AND ?';array_push($params,$bounds[0],$bounds[2],$bounds[1],$bounds[3]);}
        $filter=$where?' WHERE '.implode(' AND ',$where):'';
        $count=$db->prepare('SELECT COUNT(*) FROM community_projects p'.$filter);$count->execute($params);$total=(int)$count->fetchColumn();
        $limit=$paged?incremental_limit()+1:($mapFeed?10000:2000);
        $fields=$mapFeed?'p.id,p.title,LEFT(p.summary,180) AS summary,p.city,p.venue,p.lat,p.lng,p.status,p.photo_path,p.owner_id':"p.id, p.owner_id, p.owner_name, p.title, p.summary, p.city, p.venue, p.lat, p.lng, p.starts_on, p.roles_json, p.status, p.result_text, p.photo_path, p.created_at,
            (SELECT COUNT(*) FROM community_project_members m WHERE m.project_id=p.id AND m.status='approved') AS member_count";
        $query=$db->prepare('SELECT '.$fields.' FROM community_projects p'.$filter." ORDER BY CASE WHEN p.status='open' THEN 0 ELSE 1 END,p.created_at DESC,p.id LIMIT ?");
        foreach ($params as $index => $value) $query->bindValue($index + 1, $value);
        $query->bindValue(count($params) + 1, $limit, PDO::PARAM_INT);
        $query->execute();
        $projects = $query->fetchAll();
        foreach ($projects as &$project) {
            $project['photo_path'] = projects_public_cover($project['photo_path'] ?? null);
            $project['roles'] = json_decode($project['roles_json'] ?? '[]', true) ?: [];
            $project['is_owner'] = $userId !== '' && $project['owner_id'] === $userId;
            unset($project['owner_id']);
            unset($project['roles_json']);
        }
        unset($project);
        if (!$mapFeed) {
            pw_attach_list($db,$projects);
            foreach ($projects as &$project) projects_filter_result_photos($project);
            unset($project);
        }
        $myIds = [];
        if ($userId !== '' && !$mapFeed) {
            $memberParams=[$userId];$memberFilter='';if($paged){$ids=array_column($projects,'id');$memberFilter=$ids?' AND project_id IN ('.implode(',',array_fill(0,count($ids),'?')).')':' AND 1=0';$memberParams=array_merge($memberParams,$ids);}
            $mine = $db->prepare("SELECT project_id FROM community_project_members WHERE user_id = ? AND status IN ('pending','approved')".$memberFilter);
            $mine->execute($memberParams);
            $myIds = $mine->fetchAll(PDO::FETCH_COLUMN);
        }
        if($paged||$mapFeed){$more=$paged&&count($projects)>incremental_limit();if($more)array_pop($projects);$feed=incremental_feed($projects,'projects:'.($mapFeed?'map:'.(string)($_GET['bbox']??''):$tab.':'.$term),['total'=>$total,'has_more'=>$more]);$feed['my_ids']=$myIds;$feed['user_id']=$userId;$feed['csrf']=$csrf;projects_reply($feed);}
        projects_reply(['success' => true, 'projects' => $projects, 'my_ids' => $myIds, 'user_id' => $userId, 'csrf' => $csrf]);
    }
    if ($method !== 'POST') projects_reply(['success' => false, 'error' => 'მეთოდი მიუღებელია.'], 405);
    if ($userId === '') projects_reply(['success' => false, 'error' => 'შედით ანგარიშში, რომ გააგრძელოთ.'], 401);
    $host = strtolower((string)($_SERVER['HTTP_HOST'] ?? ''));
    $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== explode(':', $host)[0]) {
        projects_reply(['success' => false, 'error' => 'მოთხოვნა უარყოფილია.'], 403);
    }
    $multipart = strpos(strtolower((string)($_SERVER['CONTENT_TYPE'] ?? '')), 'multipart/form-data') === 0;
    $input = $multipart ? $_POST : maps_security_read_web_json(65536);
    if (empty($_SESSION['projects_csrf'])) $_SESSION['projects_csrf'] = bin2hex(random_bytes(24));
    if (!is_string($input['csrf'] ?? null) || !hash_equals((string)$_SESSION['projects_csrf'], $input['csrf'])) {
        projects_reply(['success' => false, 'code' => 'csrf_expired', 'csrf' => $_SESSION['projects_csrf'], 'error' => 'გვერდი განაახლეთ და სცადეთ ხელახლა.'], 403);
    }
    $action = projects_text($input['action'] ?? '');
    $id = projects_text($input['id'] ?? '');
    if ($action !== 'create' && ($id === '' || strlen($id) > 32)) {
        projects_reply(['success'=>false,'error'=>'პროექტის კოდი არასწორია.'],422);
    }
    if ($action === 'events_read') {
        $section = projects_text($input['section'] ?? '', 20);
        $kinds = $section === 'chat' ? ['message'] : ($section === 'updates' ? ['update'] : ['join_request', 'join_approved', 'join_declined', 'finished', 'update']);
        projects_events_schema($db);
        $holders = implode(',', array_fill(0, count($kinds), '?'));
        $statement = $db->prepare("UPDATE community_project_events SET read_at = NOW() WHERE recipient_id = ? AND project_id = ? AND kind IN ($holders) AND read_at IS NULL");
        $statement->execute(array_merge([$userId, $id], $kinds));
        projects_reply(['success' => true]);
    }
    projects_events_schema($db);
    if($action==='update')projects_updates_schema($db);
    if ($action === 'create' || $action === 'edit') {
        if (!$schemaExists) projects_schema($db);
        else projects_photo_schema($db);
        $editing=$action==='edit';$oldProject=null;
        if($editing){$db->beginTransaction();$q=$db->prepare('SELECT * FROM community_projects WHERE id=? FOR UPDATE');$q->execute([$id]);$oldProject=$q->fetch();if(!$oldProject||$oldProject['owner_id']!==$userId)projects_reply(['success'=>false,'error'=>'რედაქტირება მხოლოდ ავტორს შეუძლია.'],403);if(!in_array($oldProject['status'],['open','active'],true))projects_reply(['success'=>false,'error'=>'დახურული პროექტი აღარ რედაქტირდება.'],409);}
        $title = projects_text($input['title'] ?? '', 140);
        $summary = projects_text($input['summary'] ?? '', 2000);
        $city = projects_text($input['city'] ?? '', 100);
        $venue = projects_text($input['venue'] ?? '', 180);
        $lat = is_numeric($input['lat'] ?? null) ? (float)$input['lat'] : null;
        $lng = is_numeric($input['lng'] ?? null) ? (float)$input['lng'] : null;
        if ($lat !== null && ($lat < -90 || $lat > 90)) $lat = null;
        if ($lng !== null && ($lng < -180 || $lng > 180)) $lng = null;
        if (($lat === null) !== ($lng === null)) { $lat = null; $lng = null; }
        $date = projects_text($input['starts_on'] ?? '');
        $rawRoles = $input['roles'] ?? [];
        if (is_string($rawRoles) && strlen($rawRoles) <= 8192) $rawRoles = json_decode($rawRoles, true, 8);
        $roles = [];
        if (is_array($rawRoles)) {
            foreach (array_slice($rawRoles, 0, 8) as $role) {
                $role = projects_text($role, 100);
                if ($role !== '' && !in_array($role, $roles, true)) $roles[] = $role;
            }
        }
        if (mb_strlen($title) < 5 || mb_strlen($summary) < 20 || $city === '' || !$roles) {
            projects_reply(['success' => false, 'error' => 'შეავსეთ სათაური, აღწერა, ქალაქი და მინიმუმ ერთი საჭირო როლი.'], 422);
        }
        if ($date !== '' && !pw_date($date)) {
            projects_reply(['success' => false, 'error' => 'თარიღი არასწორია.'], 422);
        }
        if(!$editing)$id = bin2hex(random_bytes(12));
        $oldMeta=pw_read($db,$id);$meta=pw_normalize($db,$input,$roles,$oldMeta);
        if($editing){
            $posted=$input['workspace']??[];if(is_string($posted))$posted=json_decode($posted,true)?:[];
            if((int)($posted['version']??0)!==(int)$oldMeta['version'])projects_reply(['success'=>false,'error'=>'პროექტი შეიცვალა. განაახლე გვერდი რედაქტირებამდე.'],409);
            $q=$db->prepare("SELECT role_label,status FROM community_project_members WHERE project_id=? AND status IN ('pending','approved')");$q->execute([$id]);
            foreach($q as $m)if(!in_array($m['role_label'],$roles,true))projects_reply(['success'=>false,'error'=>'როლს აქტიური მონაწილე ან განაცხადი აქვს. ჯერ მართე მონაწილეობა.'],422);
            foreach(pw_counts($db,$id) as $label=>$filled){$capacity=pw_capacity($meta,$label);if($capacity!==null&&$capacity<(int)$filled)projects_reply(['success'=>false,'error'=>'როლის რაოდენობა მიღებულ მონაწილეებზე ნაკლები ვერ იქნება.'],422);}
        }
        try {
            $photoPath = projects_store_photo($_FILES['photo'] ?? [], $id.'-'.bin2hex(random_bytes(6)));
        } catch (InvalidArgumentException $error) {
            projects_reply(['success' => false, 'error' => $error->getMessage()], 422);
        }
        try {
            if(!$db->inTransaction())$db->beginTransaction();
            if($editing){
                $statement=$db->prepare('UPDATE community_projects SET title=?,summary=?,city=?,venue=?,lat=?,lng=?,starts_on=?,roles_json=?,photo_path=?,updated_at=NOW() WHERE id=?');
                $statement->execute([$title,$summary,$city,$venue,$lat,$lng,$date?:null,json_encode($roles,JSON_UNESCAPED_UNICODE),$photoPath?:$oldProject['photo_path'],$id]);
            }else{
            $statement = $db->prepare('INSERT INTO community_projects (id, owner_id, owner_name, title, summary, city, venue, lat, lng, starts_on, roles_json, photo_path) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $statement->execute([$id, $userId, $userName, $title, $summary, $city, $venue, $lat, $lng, $date ?: null, json_encode($roles, JSON_UNESCAPED_UNICODE), $photoPath]);
            }
            pw_save($db,$id,$meta);
            if($editing)projects_notify($db,$id,projects_team_ids($db,$id,$userId),'update','პროექტის დეტალები განახლდა',$title);
        } catch (Throwable $error) {
            if ($photoPath !== '') @unlink(__DIR__ . $photoPath);
            throw $error;
        }
        projects_reply(['success' => true, 'id' => $id]);
    }
    if ($action === 'decide' && ($input['decision'] ?? null) === 'approve') {
        // Schema setup can implicitly commit a MySQL transaction.
        projects_events_schema($db);
        require_once __DIR__.'/notification-center-helper.php';
        imv_notice_schema($db);
    }
    $db->beginTransaction();
    $find = $db->prepare('SELECT * FROM community_projects WHERE id = ? FOR UPDATE');
    $find->execute([$id]);
    $project = $find->fetch();
    if (!$project) projects_reply(['success' => false, 'error' => 'პროექტი ვერ მოიძებნა.'], 404);
    $owner = $project['owner_id'] === $userId;
    pw_action($db,$project,$input,$userId,$owner);
    $workspace=pw_read($db,$id);
    if ($action === 'join') {
        if ($owner || !in_array($project['status'],['open','active'],true) || !$workspace['recruitment']) projects_reply(['success' => false, 'error' => 'ამ პროექტზე განაცხადის გაგზავნა შეუძლებელია.'], 422);
        $role = projects_text($input['role'] ?? '', 100);
        $roles = json_decode($project['roles_json'], true) ?: [];
        if (!in_array($role, $roles, true)) projects_reply(['success' => false, 'error' => 'აირჩიეთ საჭირო როლი.'], 422);
        $capacity=pw_capacity($workspace,$role);$counts=pw_counts($db,$id);
        if($capacity!==null&&(int)($counts[$role]??0)>=$capacity)projects_reply(['success'=>false,'error'=>'ეს როლი უკვე შევსებულია. აირჩიე სხვა როლი.'],409);
        $previous = $db->prepare('SELECT status FROM community_project_members WHERE project_id = ? AND user_id = ?');
        $previous->execute([$id, $userId]);
        $previousStatus = (string)($previous->fetchColumn() ?: '');
        $statement = $db->prepare("INSERT INTO community_project_members (project_id, user_id, display_name, role_label, status) VALUES (?, ?, ?, ?, 'pending') ON DUPLICATE KEY UPDATE role_label = IF(status = 'approved', role_label, VALUES(role_label)), status = IF(status = 'approved', status, 'pending')");
        $statement->execute([$id, $userId, $userName, $role]);
        if ($previousStatus !== 'pending' && $previousStatus !== 'approved') projects_notify($db, $id, [$project['owner_id']], 'join_request', 'პროექტში გაწევრიანების მოთხოვნა', $userName . ' · ' . $project['title']);
        projects_reply(['success' => true]);
    }
    if ($action === 'decide') {
        if (!$owner || !in_array($project['status'],['open','active'],true)) projects_reply(['success' => false, 'error' => 'წვდომა უარყოფილია.'], 403);
        $target = $input['user_id'] ?? null;
        $choice = $input['decision'] ?? null;
        if (!maps_security_mission_id($target) || !in_array($choice, ['approve','decline'], true)) {
            projects_reply(['success'=>false,'error'=>'მონაწილე ან გადაწყვეტილება არასწორია.'],422);
        }
        $decision = $choice === 'approve' ? 'approved' : 'declined';
        if($decision==='approved'){
            $q=$db->prepare("SELECT role_label FROM community_project_members WHERE project_id=? AND user_id=? AND status='pending'");$q->execute([$id,$target]);$role=$q->fetchColumn();$capacity=$role===false?null:pw_capacity($workspace,$role);$counts=pw_counts($db,$id);
            if($capacity!==null&&(int)($counts[$role]??0)>=$capacity)projects_reply(['success'=>false,'error'=>'ამ როლზე ადგილები შევსებულია.'],409);
        }
        $statement = $db->prepare("UPDATE community_project_members SET status = ? WHERE project_id = ? AND user_id = ? AND status = 'pending'");
        $statement->execute([$decision, $id, $target]);
        if ($statement->rowCount() === 0) projects_reply(['success' => false, 'error' => 'განაცხადი აღარ არის აქტიური.'], 409);
        projects_notify($db, $id, [$target], $decision === 'approved' ? 'join_approved' : 'join_declined', $decision === 'approved' ? 'პროექტში მიგიღეს' : 'პროექტის განაცხადი განახლდა', $project['title']);
        projects_reply(['success' => true]);
    }
    if ($action === 'message') {
        $member = $db->prepare("SELECT 1 FROM community_project_members WHERE project_id = ? AND user_id = ? AND status = 'approved'");
        $member->execute([$id, $userId]);
        if (!$owner && !$member->fetchColumn()) projects_reply(['success' => false, 'error' => 'ჩატი მხოლოდ გუნდის წევრებისთვისაა.'], 403);
        $body = projects_text($input['body'] ?? '', 2000);
        if ($body === '') projects_reply(['success' => false, 'error' => 'დაწერეთ შეტყობინება.'], 422);
        $statement = $db->prepare('INSERT INTO community_project_messages (project_id, user_id, display_name, body) VALUES (?, ?, ?, ?)');
        $statement->execute([$id, $userId, $userName, $body]);
        $recipients = projects_team_ids($db, $id, $userId);
        if (!$owner) $recipients[] = $project['owner_id'];
        projects_notify($db, $id, $recipients, 'message', 'ახალი შეტყობინება პროექტში', $project['title'] . ' · ' . $userName);
        projects_reply(['success' => true]);
    }
    if ($action === 'update') {
        if (!$owner) projects_reply(['success' => false, 'error' => 'სიახლის გამოქვეყნება მხოლოდ ავტორს შეუძლია.'], 403);
        $title = projects_text($input['title'] ?? '', 140);
        $body = projects_text($input['body'] ?? '', 2500);
        if (mb_strlen($title) < 4 || mb_strlen($body) < 10) projects_reply(['success' => false, 'error' => 'შეავსეთ სიახლის სათაური და აღწერა.'], 422);
        projects_updates_schema($db);
        $statement = $db->prepare('INSERT INTO community_project_updates (project_id, author_id, author_name, title, body) VALUES (?, ?, ?, ?, ?)');
        $statement->execute([$id, $userId, $userName, $title, $body]);
        projects_notify($db, $id, projects_team_ids($db, $id, $userId), 'update', 'პროექტის ახალი სიახლე', $project['title'] . ' · ' . $title);
        projects_reply(['success' => true]);
    }
    if ($action === 'finish') {
        if (!$owner || !in_array($project['status'],['open','active'],true)) projects_reply(['success' => false, 'error' => 'წვდომა უარყოფილია.'], 403);
        $result = projects_text($input['result'] ?? '', 2500);
        if (mb_strlen($result) < 20) projects_reply(['success' => false, 'error' => 'მოკლედ აღწერეთ მიღწეული შედეგი.'], 422);
        $participants=$input['result_participants']??'';
        if($participants!==''){ $participants=filter_var($participants,FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>100000]]);if($participants===false)projects_reply(['success'=>false,'error'=>'მონაწილეთა რაოდენობა არასწორია.'],422);$workspace['result_participants']=$participants;}
        if(isset($_FILES['photo'])){try{$path=projects_store_photo($_FILES['photo'],$id.'-result-'.bin2hex(random_bytes(6)));if($path)$workspace['result_photos'][]=$path;}catch(InvalidArgumentException $error){projects_reply(['success'=>false,'error'=>$error->getMessage()],422);}}
        $workspace['recruitment']=false;pw_save($db,$id,$workspace);
        $statement = $db->prepare("UPDATE community_projects SET status = 'completed', result_text = ? WHERE id = ? AND owner_id = ?");
        $statement->execute([$result, $id, $userId]);
        projects_notify($db, $id, projects_team_ids($db, $id, $userId), 'finished', 'პროექტი დასრულდა', $project['title']);
        projects_reply(['success' => true]);
    }
    projects_reply(['success' => false, 'error' => 'მოქმედება უცნობია.'], 400);
} catch (Throwable $error) {
    error_log('Community projects: ' . $error->getMessage());
    projects_reply(['success' => false, 'error' => 'სერვერთან კავშირი ვერ მოხერხდა. სცადეთ მოგვიანებით.'], 500);
}
