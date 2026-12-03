<?php
declare(strict_types=1);

// Keep PHP and MySQL clocks aligned to Asia/Bangkok so presence/typing/timeout never drift.
date_default_timezone_set('Asia/Bangkok');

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
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $cfg['db_host'], $cfg['db_port'], $cfg['db_name']);

    // Retry briefly on Shared Hosting max_user_connections bursts (MySQL 1203/1040/1226)
    $lastErr = null;
    for ($attempt = 0; $attempt < 4; $attempt++) {
        try {
            $pdo = new PDO($dsn, $cfg['db_user'], $cfg['db_pass'], $opts);
            $lastErr = null;
            break;
        } catch (PDOException $e) {
            $msg = $e->getMessage();
            $code = (int)$e->getCode();
            if ($code === 1049 || str_contains($msg, 'Unknown database')) {
                $bootstrap = new PDO($dsnNoDb, $cfg['db_user'], $cfg['db_pass'], $opts);
                $safeDb = preg_replace('/[^a-zA-Z0-9_]/', '', (string)$cfg['db_name']);
                if ($safeDb !== '') {
                    $bootstrap->exec("CREATE DATABASE IF NOT EXISTS `{$safeDb}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
                    $bootstrap->exec("USE `{$safeDb}`");
                }
                $schema = file_get_contents(__DIR__ . '/schema.sql');
                if ($schema !== false) {
                    $bootstrap->exec($schema);
                }
                $pdo = new PDO($dsn, $cfg['db_user'], $cfg['db_pass'], $opts);
                $lastErr = null;
                break;
            }
            $isConnLimit = in_array($code, [1040, 1203, 1226], true)
                || str_contains($msg, 'max_user_connections')
                || str_contains($msg, 'Too many connections');
            if ($isConnLimit && $attempt < 3) {
                usleep(random_int(55000, 145000));
                $lastErr = $e;
                continue;
            }
            throw $e;
        }
    }
    if ($pdo === null && $lastErr !== null) {
        throw $lastErr;
    }

    $pdo->exec("SET time_zone = '+07:00'");
    return $pdo;
}

function send_json(int $status, array $payload, bool $noStore = true): never {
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
