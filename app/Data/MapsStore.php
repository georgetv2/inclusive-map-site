<?php
require_once dirname(__DIR__) . '/Database/Connection.php';

final class MapsStore
{
    private const TABLES = [
        'osm_places.json' => ['places', 'id', false, true],
        'categories.json' => ['categories', 'id', false, true],
        'site_config.json' => ['site_config', 'config_key', true, true],
        'ai_scans.json' => ['ai_scans', 'id', false, true],
        'place_requests.json' => ['place_requests', 'id', false, true],
        'email_templates.json' => ['email_templates', 'template_key', true, true],
        'b2b_companies.json' => ['b2b_companies', 'id', false, true],
        'users.json' => ['users', 'id', false, false],
        'volunteer_requests.json' => ['volunteer_requests', 'id', false, false],
        'volunteer_reviews.json' => ['volunteer_reviews', 'id', false, false],
        'chat_messages.json' => ['chat_messages', 'id', false, false],
        '.inclusivehub_place_photos.json' => ['place_photos', 'id', false, false],
        '.inclusivehub_place_reviews.json' => ['place_reviews', 'place_id', true, false],
        '.inclusivehub_maps2_api_tokens.json' => ['api_tokens', 'id', false, false],
    ];

    public static function supports(string $path): bool
    {
        return isset(self::TABLES[basename($path)]);
    }

    /** Read a named database collection without relying on legacy JSON paths. */
    public static function readCollection(string $name): array
    {
        return self::read(self::collectionPath($name));
    }

    /** Preserve the existing locking and notification behavior for collection writes. */
    public static function writeCollection(string $name, array $records): bool
    {
        return self::write(self::collectionPath($name), $records);
    }

    private static function collectionPath(string $name): string
    {
        $collections = [
            'users' => 'users.json',
            'missions' => 'volunteer_requests.json',
            'volunteer_reviews' => 'volunteer_reviews.json',
            'chat_messages' => 'chat_messages.json',
            'places' => 'osm_places.json',
            'categories' => 'categories.json',
            'site_config' => 'site_config.json',
        ];
        if (!isset($collections[$name])) throw new InvalidArgumentException('Unknown collection');
        return $collections[$name];
    }

    public static function read(string $path): array
    {
        [$table, $key, $associative, $active] = self::definition($path);
        $where = $active ? ' WHERE active=1' : '';
        $order = $table === 'places' ? ' ORDER BY CAST(id AS UNSIGNED), id' : ($table === 'chat_messages' ? ' ORDER BY sent_at, id' : '');
        $rows = MapsDatabaseConnection::get()->query("SELECT $key,payload FROM $table$where$order")->fetchAll(PDO::FETCH_ASSOC);
        $result = [];
        foreach ($rows as $row) {
            $value = json_decode($row['payload'], true, 512, JSON_THROW_ON_ERROR);
            if ($associative) $result[$row[$key]] = $value;
            else $result[] = $value;
        }
        return $result;
    }

    public static function write(string $path, array $data): bool
    {
        [$table, $key, $associative, $active] = self::definition($path);
        $pdo = MapsDatabaseConnection::get();
        $lock = 'ih_store_' . $table;
        $locked = false;
        try {
            $statement = $pdo->prepare('SELECT GET_LOCK(?,10)');
            $statement->execute([$lock]);
            $locked = (bool)$statement->fetchColumn();
            if (!$locked) throw new RuntimeException('Data store lock timeout');
            $notificationRows=null;
            if(in_array($table,['volunteer_requests','chat_messages'],true)){
                try{require_once dirname(__DIR__,2).'/notification-center-helper.php';imv_notice_schema($pdo);$notificationRows=[];foreach($pdo->query('SELECT payload FROM '.$table)->fetchAll(PDO::FETCH_COLUMN) as $raw){$row=json_decode($raw,true)?:[];$notificationRows[(string)($row['id']??'')]=$row;}}catch(Throwable $e){error_log('Notification setup: '.$e->getMessage());}
            }
            $pdo->beginTransaction();
            // A profile snapshot taken before a password reset must not restore old credentials.
            $resetCredentials = [];
            if ($table === 'users') {
                foreach ($pdo->query("SELECT id,payload FROM users WHERE JSON_EXTRACT(payload,'$.password_changed_at') IS NOT NULL")->fetchAll(PDO::FETCH_ASSOC) as $stored) {
                    $record = json_decode($stored['payload'], true) ?: [];
                    $resetCredentials[(string)$stored['id']] = [
                        'password_hash' => $record['password_hash'] ?? '',
                        'password_changed_at' => $record['password_changed_at'] ?? 0,
                        'email' => $record['email'] ?? '',
                        'username' => $record['username'] ?? '',
                        'email_verified_at' => $record['email_verified_at'] ?? null
                    ];
                }
            }
            if ($active) $pdo->exec("UPDATE $table SET active=0");
            $columns = self::extraColumns($table);
            $names = array_merge([$key, 'payload'], array_keys($columns), $active ? ['active'] : []);
            $marks = implode(',', array_fill(0, count($names), '?'));
            $updates = implode(',', array_map(static function ($name) { return "$name=VALUES($name)"; }, array_slice($names, 1)));
            $sql = "INSERT INTO $table(" . implode(',', $names) . ") VALUES($marks) ON DUPLICATE KEY UPDATE $updates";
            $insert = $pdo->prepare($sql);
            $ids = [];
            foreach ($data as $index => $value) {
                if (!$associative && !is_array($value)) throw new InvalidArgumentException('Invalid data row');
                $id = (string)($associative ? $index : ($value['id'] ?? $index));
                if ($id === '') throw new InvalidArgumentException('Missing row id');
                if (isset($resetCredentials[$id]) && (float)$resetCredentials[$id]['password_changed_at'] > (float)($value['password_changed_at'] ?? 0)) {
                    $value['password_hash'] = $resetCredentials[$id]['password_hash'];
                    $value['password_changed_at'] = $resetCredentials[$id]['password_changed_at'];
                    $value['email'] = $resetCredentials[$id]['email'];
                    $value['username'] = $resetCredentials[$id]['username'];
                    $value['email_verified_at'] = $resetCredentials[$id]['email_verified_at'];
                    unset($value['pending_email_change']);
                }
                $ids[] = $id;
                $params = [$id, json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR)];
                foreach ($columns as $field) $params[] = self::extraValue($value, $field);
                if ($active) $params[] = 1;
                $insert->execute($params);
            }
            if (!$active) {
                if ($ids) {
                    $marks = implode(',', array_fill(0, count($ids), '?'));
                    $delete = $pdo->prepare("DELETE FROM $table WHERE $key NOT IN ($marks)");
                    $delete->execute($ids);
                } else $pdo->exec("DELETE FROM $table");
            }
            $pdo->commit();
            if($notificationRows!==null){try{
                foreach($data as $row){$id=(string)($row['id']??'');$old=$notificationRows[$id]??[];if($table==='volunteer_requests')imv_notice_request($pdo,$old,$row);elseif(!$old)imv_notice_message($pdo,$row);unset($notificationRows[$id]);}
                if($table==='volunteer_requests')foreach($notificationRows as $old)imv_notice_request($pdo,$old,array_replace($old,['status'=>'cancelled']));
            }catch(Throwable $e){error_log('Notification delivery: '.$e->getMessage());}}
            return true;
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            error_log('Maps store write ' . $table . ': ' . $e->getMessage());
            return false;
        } finally {
            if ($locked) {
                $release = $pdo->prepare('SELECT RELEASE_LOCK(?)');
                $release->execute([$lock]);
            }
        }
    }

    public static function edit(string $path, callable $callback)
    {
        [$table] = self::definition($path);
        $pdo = MapsDatabaseConnection::get();
        $lock = 'ih_edit_' . $table;
        $statement = $pdo->prepare('SELECT GET_LOCK(?,10)');
        $statement->execute([$lock]);
        if (!(bool)$statement->fetchColumn()) throw new RuntimeException('Data store is busy');
        try {
            $rows = self::read($path);
            $result = $callback($rows);
            if (!self::write($path, $rows)) throw new RuntimeException('Data store save failed');
            return $result;
        } finally {
            $release = $pdo->prepare('SELECT RELEASE_LOCK(?)');
            $release->execute([$lock]);
        }
    }

    private static function definition(string $path): array
    {
        $definition = self::TABLES[basename($path)] ?? null;
        if ($definition === null) throw new InvalidArgumentException('Unknown data store');
        return $definition;
    }

    private static function extraColumns(string $table): array
    {
        return [
            'places' => ['category' => 'category', 'lat' => 'lat', 'lng' => 'lng', 'verified' => 'verified'],
            'ai_scans' => ['created_at_value' => 'created_at'],
            'place_requests' => ['invoice_code' => 'invoice_code', 'payment_status' => 'payment_status', 'contact_email' => 'contact_email'],
            'b2b_companies' => ['email' => 'email', 'city' => 'city', 'offer_sent' => 'offer_sent'],
            'users' => ['username' => 'username', 'role' => 'role'],
            'volunteer_requests' => ['requester_id' => 'requester_id', 'volunteer_id' => 'volunteer_id', 'place_id' => 'place_id', 'status' => 'status', 'event_time' => 'date_time'],
            'volunteer_reviews' => ['request_id' => 'request_id', 'volunteer_id' => 'volunteer_id', 'requester_id' => 'requester_id', 'rating' => 'rating'],
            'chat_messages' => ['request_id' => 'request_id', 'sender_id' => 'sender_id', 'sent_at' => 'timestamp'],
            'place_photos' => ['place_id' => 'place_id', 'status' => 'status'],
            'api_tokens' => ['token_hash' => 'token_hash', 'user_id' => 'user_id', 'expires_at' => 'expires_at'],
        ][$table] ?? [];
    }

    private static function extraValue($row, string $field)
    {
        $value = is_array($row) ? ($row[$field] ?? null) : null;
        // PDO binds false as an empty string when execute() receives an array.
        // Persist boolean SQL columns as integers in strict database mode.
        return is_bool($value) ? (int)$value : $value;
    }
}
