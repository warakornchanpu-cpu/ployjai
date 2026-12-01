<?php
declare(strict_types=1);

function get_config(): array {
    static $cfg = null;
    if ($cfg === null) {
        $cfg = require __DIR__ . '/config.php';
    }
    return $cfg;
}

function get_pdo(): PDO {
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $cfg = get_config();
    $opts = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    $dsnNoDb = sprintf('mysql:host=%s;port=%d;charset=utf8mb4', $cfg['db_host'], $cfg['db_port']);
    try {
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $cfg['db_host'], $cfg['db_port'], $cfg['db_name']);
        $pdo = new PDO($dsn, $cfg['db_user'], $cfg['db_pass'], $opts);
    } catch (PDOException $e) {
        // Auto-create ploijai_db and tables on first run if XAMPP MySQL is running
        if ((int)$e->getCode() === 1049 || str_contains($e->getMessage(), 'Unknown database')) {
            $bootstrap = new PDO($dsnNoDb, $cfg['db_user'], $cfg['db_pass'], $opts);
            $schema = file_get_contents(__DIR__ . '/schema.sql');
            if ($schema !== false) {
                $bootstrap->exec($schema);
            }
            $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $cfg['db_host'], $cfg['db_port'], $cfg['db_name']);
            $pdo = new PDO($dsn, $cfg['db_user'], $cfg['db_pass'], $opts);
        } else {
            throw $e;
        }
    }

    // Ensure tables & new security columns exist even on existing XAMPP databases
    $check = $pdo->query("SHOW TABLES LIKE 'match_queue'")->fetchColumn();
    if (!$check) {
        $schema = file_get_contents(__DIR__ . '/schema.sql');
        if ($schema !== false) {
            $pdo->exec($schema);
        }
    } else {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS `admin_login_attempts` (
              `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
              `ip_hash` VARCHAR(40) NOT NULL,
              `attempted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
              INDEX `idx_admin_attempts_ip_time` (`ip_hash`, `attempted_at`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        $hasQIp = $pdo->query("SHOW COLUMNS FROM `match_queue` LIKE 'ip_hash'")->fetchColumn();
        if (!$hasQIp) {
            $pdo->exec("ALTER TABLE `match_queue` ADD COLUMN `ip_hash` VARCHAR(40) NULL AFTER `user_id`");
        }
        $hasRIp = $pdo->query("SHOW COLUMNS FROM `chat_rooms` LIKE 'venter_ip_hash'")->fetchColumn();
        if (!$hasRIp) {
            $pdo->exec("ALTER TABLE `chat_rooms` ADD COLUMN `venter_ip_hash` VARCHAR(40) NULL AFTER `venter_user_id`, ADD COLUMN `listener_ip_hash` VARCHAR(40) NULL AFTER `listener_user_id`");
        }
    }

    return $pdo;
}

function send_json(int $status, array $payload, bool $noStore = false): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: no-referrer');
    if ($noStore) {
        header('Cache-Control: no-store');
    }
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function read_json_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    if (strlen($raw) > 32768) {
        send_json(413, ['ok' => false, 'error' => 'PAYLOAD_TOO_LARGE']);
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        send_json(400, ['ok' => false, 'error' => 'INVALID_JSON']);
    }
    return $decoded;
}

function get_bearer_token(): ?string {
    $hdr = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$hdr && function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        $hdr = $headers['Authorization'] ?? $headers['authorization'] ?? '';
    }
    if (str_starts_with($hdr, 'Bearer ')) {
        return trim(substr($hdr, 7));
    }
    return null;
}

function make_pair_key(string $a, string $b): string {
    $pair = [$a, $b];
    sort($pair, SORT_STRING);
    return $pair[0] . '::' . $pair[1];
}

function thai_time_now(): string {
    $dt = new DateTimeImmutable('now', new DateTimeZone('Asia/Bangkok'));
    return $dt->format('H:i');
}
