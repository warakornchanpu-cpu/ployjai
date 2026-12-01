<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

const LOFI_PERSONAS = [
    'แมวดำริมหน้าต่าง',
    'พระจันทร์เสี้ยวสีพาสเทล',
    'โกโก้อุ่นยามดึก',
    'เมฆน้อยลอยเอื่อย',
    'โคมไฟไม้สักทอง',
    'ดาวตกหลังเที่ยงคืน',
    'สมุดบันทึกหน้าสุดท้าย',
    'เสียงฝนบนหลังคาไม้',
];

const EMPATHY_ACTIONS = [
    'hug' => [
        'id' => 'hug',
        'label' => 'ส่งกอด',
        'systemText' => 'ส่งอ้อมกอดอุ่นๆ ให้คู่สนทนา',
        'glowColor' => 'rgba(242, 181, 212, 0.28)',
    ],
    'pat' => [
        'id' => 'pat',
        'label' => 'ตบบ่าเบาๆ',
        'systemText' => 'ตบบ่าให้กำลังใจเบาๆ',
        'glowColor' => 'rgba(214, 194, 255, 0.28)',
    ],
    'cocoa' => [
        'id' => 'cocoa',
        'label' => 'ส่งโกโก้อุ่นๆ',
        'systemText' => 'เลื่อนแก้วโกโก้อุ่นๆ ให้ตรงหน้า',
        'glowColor' => 'rgba(203, 235, 255, 0.24)',
    ],
];

const REPORT_REASONS = [
    'harassment' => 'คุกคามทางเพศ / ล่วงละเมิด',
    'verbal_abuse' => 'ใช้ถ้อยคำรุนแรง / ซ้ำเติม',
    'privacy_violation' => 'ขอข้อมูลส่วนตัว / นัดพบภายนอก',
    'spam' => 'โฆษณา / สแปมก่อกวน',
];

// CORS for Vite dev server & XAMPP Apache
$cfg = get_config();
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = array_map('trim', explode(',', $cfg['allowed_origins']));
if ($origin && in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Client-Id');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
}
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$rawPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
// Support both /api/... and /ploijai/php-api/api/... when hosted in XAMPP htdocs
$apiPos = strpos($rawPath, '/api/');
$path = $apiPos !== false ? substr($rawPath, $apiPos) : $rawPath;

function resolve_auth_user(PDO $pdo): ?array {
    $token = get_bearer_token();
    if (!$token || strlen($token) !== 64) {
        return null;
    }
    $stmt = $pdo->prepare(
        'SELECT u.id, u.email FROM auth_sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > NOW() LIMIT 1'
    );
    $stmt->execute([$token]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function get_client_id(): string {
    $raw = (string)($_SERVER['HTTP_X_CLIENT_ID'] ?? $_GET['clientId'] ?? '');
    $clean = preg_replace('/[^a-zA-Z0-9_-]/', '', substr($raw, 0, 64));
    return $clean ?: ('tab_' . bin2hex(random_bytes(8)));
}

function is_banned(PDO $pdo, string $id): bool {
    $stmt = $pdo->prepare('SELECT 1 FROM bans WHERE target_id = ? LIMIT 1');
    $stmt->execute([$id]);
    return (bool)$stmt->fetchColumn();
}

function is_pair_blocked(PDO $pdo, string $a, string $b): bool {
    $stmt = $pdo->prepare('SELECT 1 FROM blocked_pairs WHERE pair_key = ? LIMIT 1');
    $stmt->execute([make_pair_key($a, $b)]);
    return (bool)$stmt->fetchColumn();
}

function prune_stale_queues(PDO $pdo, int $staleSec): void {
    $stmt = $pdo->prepare('DELETE FROM match_queue WHERE last_seen_at < DATE_SUB(NOW(), INTERVAL ? SECOND)');
    $stmt->execute([$staleSec]);
}

function get_queue_counts(PDO $pdo, int $staleSec): array {
    prune_stale_queues($pdo, $staleSec);
    $rows = $pdo->query('SELECT role, COUNT(*) AS cnt FROM match_queue GROUP BY role')->fetchAll();
    $counts = ['venters' => 0, 'listeners' => 0];
    foreach ($rows as $r) {
        if ($r['role'] === 'venter') $counts['venters'] = (int)$r['cnt'];
        if ($r['role'] === 'listener') $counts['listeners'] = (int)$r['cnt'];
    }
    return $counts;
}

function close_room_ephemeral(PDO $pdo, string $roomId, string $reason): void {
    // Delete all chat messages immediately when a room closes (ephemeral privacy guarantee)
    $pdo->prepare('DELETE FROM chat_messages WHERE room_id = ?')->execute([$roomId]);
    $pdo->prepare("UPDATE chat_rooms SET status = 'closed', closed_reason = ? WHERE room_id = ?")->execute([$reason, $roomId]);
}

function build_session_view(array $room, string $viewerClientId, int $graceSec): array {
    $isVenter = $room['venter_client_id'] === $viewerClientId;
    $myRole = $isVenter ? 'venter' : 'listener';
    $partnerRole = $isVenter ? 'listener' : 'venter';
    $myPersona = $isVenter ? $room['venter_persona'] : $room['listener_persona'];
    $partnerPersona = $isVenter ? $room['listener_persona'] : $room['venter_persona'];
    $partnerLastSeen = strtotime($isVenter ? $room['listener_last_seen'] : $room['venter_last_seen']) ?: 0;
    $partnerTypingUntil = $isVenter ? $room['listener_typing_until'] : $room['venter_typing_until'];
    $now = time();

    return [
        'roomId' => $room['room_id'],
        'myRole' => $myRole,
        'myPersona' => $myPersona,
        'partnerRole' => $partnerRole,
        'partnerPersona' => $partnerPersona,
        'partnerConnected' => ($now - $partnerLastSeen) <= 12,
        'partnerTimedOut' => ($now - $partnerLastSeen) > $graceSec,
        'partnerTyping' => $partnerTypingUntil ? (strtotime($partnerTypingUntil) >= $now) : false,
        'status' => $room['status'],
        'closedReason' => $room['closed_reason'],
    ];
}

function format_message_for_viewer(array $row, string $viewerClientId, string $partnerPersona): array {
    $kind = $row['kind'];
    if ($kind === 'system') {
        return [
            'id' => (string)$row['id'],
            'numericId' => (int)$row['id'],
            'sender' => 'system',
            'text' => $row['text'],
            'timestamp' => $row['time_str'],
        ];
    }
    if ($kind === 'empathy') {
        $isMe = $row['sender_client_id'] === $viewerClientId;
        $act = EMPATHY_ACTIONS[$row['empathy_id']] ?? null;
        $sysText = $act ? $act['systemText'] : $row['text'];
        return [
            'id' => (string)$row['id'],
            'numericId' => (int)$row['id'],
            'sender' => 'empathy',
            'text' => $isMe ? ('คุณ' . $sysText) : ($partnerPersona . ' ' . $sysText),
            'timestamp' => $row['time_str'],
            'glow' => $act ? [
                'id' => $act['id'] . '-' . $row['id'],
                'color' => $act['glowColor'],
                'label' => $act['label'],
            ] : null,
        ];
    }
    return [
        'id' => (string)$row['id'],
        'numericId' => (int)$row['id'],
        'sender' => ($row['sender_client_id'] === $viewerClientId) ? 'me' : 'partner',
        'text' => $row['text'],
        'timestamp' => $row['time_str'],
    ];
}

function require_admin(array $cfg): void {
    $passcode = (string)$cfg['admin_passcode'];
    if ($passcode === '') {
        send_json(503, ['ok' => false, 'error' => 'ADMIN_NOT_CONFIGURED'], true);
    }
    $token = get_bearer_token();
    if (!$token || !hash_equals($passcode, $token)) {
        send_json(401, ['ok' => false, 'error' => 'UNAUTHORIZED'], true);
    }
}

try {
    $pdo = get_pdo();

    // --- Health Check ---
    if ($method === 'GET' && $path === '/api/health') {
        $counts = get_queue_counts($pdo, $cfg['queue_stale_sec']);
        $activeRooms = (int)$pdo->query("SELECT COUNT(*) FROM chat_rooms WHERE status = 'active'")->fetchColumn();
        send_json(200, [
            'status' => 'ok',
            'service' => 'ploijai-php-mysql',
            'authMode' => 'php-mysql-session',
            'persistence' => 'mysql',
            'activeRooms' => $activeRooms,
            'queues' => $counts,
        ]);
    }

    // --- Auth: Register (MySQL) ---
    if ($method === 'POST' && $path === '/api/auth/register') {
        $body = read_json_body();
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190) {
            send_json(400, ['ok' => false, 'error' => 'INVALID_EMAIL']);
        }
        if (strlen($password) < 6 || strlen($password) > 128) {
            send_json(400, ['ok' => false, 'error' => 'WEAK_PASSWORD']);
        }

        $exists = $pdo->prepare('SELECT 1 FROM users WHERE email = ? LIMIT 1');
        $exists->execute([$email]);
        if ($exists->fetchColumn()) {
            send_json(409, ['ok' => false, 'error' => 'EMAIL_EXISTS']);
        }

        $uid = 'usr_' . bin2hex(random_bytes(12));
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $pdo->prepare('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)')->execute([$uid, $email, $hash]);

        $token = bin2hex(random_bytes(32));
        $pdo->prepare('INSERT INTO auth_sessions (token, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))')
            ->execute([$token, $uid]);

        send_json(201, [
            'ok' => true,
            'user' => ['uid' => $uid, 'provider' => 'mysql', 'mode' => 'php-mysql', 'token' => $token],
        ], true);
    }

    // --- Auth: Login (MySQL) ---
    if ($method === 'POST' && $path === '/api/auth/login') {
        $body = read_json_body();
        $email = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');

        $stmt = $pdo->prepare('SELECT id, password_hash FROM users WHERE email = ? LIMIT 1');
        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            send_json(401, ['ok' => false, 'error' => 'INVALID_CREDENTIALS'], true);
        }

        $token = bin2hex(random_bytes(32));
        $pdo->prepare('INSERT INTO auth_sessions (token, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 DAY))')
            ->execute([$token, $user['id']]);

        send_json(200, [
            'ok' => true,
            'user' => ['uid' => $user['id'], 'provider' => 'mysql', 'mode' => 'php-mysql', 'token' => $token],
        ], true);
    }

    // --- Auth: Session Check & Logout ---
    if ($method === 'GET' && $path === '/api/auth/me') {
        $u = resolve_auth_user($pdo);
        if (!$u) {
            send_json(401, ['ok' => false, 'error' => 'UNAUTHENTICATED'], true);
        }
        send_json(200, ['ok' => true, 'user' => ['uid' => $u['id'], 'provider' => 'mysql', 'mode' => 'php-mysql']], true);
    }

    if ($method === 'POST' && $path === '/api/auth/logout') {
        $token = get_bearer_token();
        if ($token) {
            $pdo->prepare('DELETE FROM auth_sessions WHERE token = ?')->execute([$token]);
        }
        send_json(200, ['ok' => true]);
    }

    // --- Queue Counts (Public for HomePage badges) ---
    if ($method === 'GET' && $path === '/api/queue/counts') {
        send_json(200, ['ok' => true, 'counts' => get_queue_counts($pdo, $cfg['queue_stale_sec'])]);
    }

    // --- Queue Join (FIFO Transactional Matchmaking) ---
    if ($method === 'POST' && $path === '/api/queue/join') {
        $user = resolve_auth_user($pdo);
        $clientId = get_client_id();
        $userId = $user ? $user['id'] : $clientId;

        if (is_banned($pdo, $userId) || is_banned($pdo, $clientId)) {
            send_json(403, ['ok' => false, 'error' => 'BANNED']);
        }

        $body = read_json_body();
        $role = ($body['role'] ?? '') === 'listener' ? 'listener' : 'venter';
        $moodRaw = trim((string)($body['mood'] ?? ''));
        $mood = $moodRaw !== '' ? mb_substr($moodRaw, 0, 24) : null;

        $pdo->beginTransaction();
        try {
            prune_stale_queues($pdo, $cfg['queue_stale_sec']);
            $pdo->prepare('DELETE FROM match_queue WHERE client_id = ?')->execute([$clientId]);

            // Close any existing active room for this client
            $existing = $pdo->prepare(
                "SELECT room_id FROM chat_rooms WHERE status = 'active' AND (venter_client_id = ? OR listener_client_id = ?) LIMIT 1"
            );
            $existing->execute([$clientId, $clientId]);
            if ($oldRoomId = $existing->fetchColumn()) {
                close_room_ephemeral($pdo, (string)$oldRoomId, 'partner_left');
            }

            $oppositeRole = $role === 'venter' ? 'listener' : 'venter';
            $stmt = $pdo->prepare(
                'SELECT client_id, user_id, role, mood FROM match_queue WHERE role = ? ORDER BY created_at ASC FOR UPDATE'
            );
            $stmt->execute([$oppositeRole]);
            $candidates = $stmt->fetchAll();

            $partner = null;
            foreach ($candidates as $cand) {
                if ($cand['client_id'] === $clientId || $cand['user_id'] === $userId) {
                    continue;
                }
                if (is_pair_blocked($pdo, $userId, $cand['user_id'])) {
                    continue;
                }
                $partner = $cand;
                break;
            }

            if ($partner) {
                $pdo->prepare('DELETE FROM match_queue WHERE client_id = ?')->execute([$partner['client_id']]);

                $roomId = 'rm_' . bin2hex(random_bytes(16));
                $personas = LOFI_PERSONAS;
                shuffle($personas);
                $vPersona = $personas[0];
                $lPersona = $personas[1];

                $v = $role === 'venter'
                    ? ['client_id' => $clientId, 'user_id' => $userId, 'mood' => $mood]
                    : $partner;
                $l = $role === 'listener'
                    ? ['client_id' => $clientId, 'user_id' => $userId, 'mood' => $mood]
                    : $partner;

                $pdo->prepare(
                    "INSERT INTO chat_rooms (
                        room_id, venter_client_id, venter_user_id, venter_persona, venter_mood, venter_last_seen,
                        listener_client_id, listener_user_id, listener_persona, listener_mood, listener_last_seen, status
                    ) VALUES (?, ?, ?, ?, ?, NOW(), ?, ?, ?, ?, NOW(), 'active')"
                )->execute([
                    $roomId,
                    $v['client_id'], $v['user_id'], $vPersona, $v['mood'],
                    $l['client_id'], $l['user_id'], $lPersona, $l['mood'],
                ]);

                $moodSuffix = $v['mood'] ? (' · ความรู้สึกของผู้ระบาย: #' . $v['mood']) : '';
                $greeting = sprintf('จับคู่สำเร็จแล้ว · เริ่มต้นบทสนทนาในพื้นที่ปลอดภัยได้เลยครับ%s', $moodSuffix);
                $pdo->prepare(
                    "INSERT INTO chat_messages (room_id, sender_client_id, kind, text, time_str) VALUES (?, NULL, 'system', ?, ?)"
                )->execute([$roomId, $greeting, thai_time_now()]);

                $pdo->commit();
                send_json(200, ['ok' => true, 'matched' => true, 'roomId' => $roomId, 'counts' => get_queue_counts($pdo, $cfg['queue_stale_sec'])]);
            }

            $pdo->prepare(
                'INSERT INTO match_queue (client_id, user_id, role, mood, last_seen_at) VALUES (?, ?, ?, ?, NOW())'
            )->execute([$clientId, $userId, $role, $mood]);

            $pdo->commit();
            send_json(200, ['ok' => true, 'matched' => false, 'counts' => get_queue_counts($pdo, $cfg['queue_stale_sec'])]);
        } catch (Throwable $txErr) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $txErr;
        }
    }

    // --- Queue Cancel ---
    if ($method === 'POST' && $path === '/api/queue/cancel') {
        $clientId = get_client_id();
        $pdo->prepare('DELETE FROM match_queue WHERE client_id = ?')->execute([$clientId]);
        send_json(200, ['ok' => true, 'counts' => get_queue_counts($pdo, $cfg['queue_stale_sec'])]);
    }

    // --- Unified HTTP Polling Endpoint (Queue Heartbeat + Match Discovery + Live Chat Sync) ---
    if ($method === 'GET' && $path === '/api/poll') {
        $user = resolve_auth_user($pdo);
        $clientId = get_client_id();
        $userId = $user ? $user['id'] : $clientId;
        $roomIdParam = trim((string)($_GET['roomId'] ?? ''));
        $afterId = max(0, (int)($_GET['afterId'] ?? 0));

        // Update queue heartbeat if waiting
        $pdo->prepare('UPDATE match_queue SET last_seen_at = NOW() WHERE client_id = ?')->execute([$clientId]);
        $counts = get_queue_counts($pdo, $cfg['queue_stale_sec']);

        if (is_banned($pdo, $userId) || is_banned($pdo, $clientId)) {
            $pdo->prepare('DELETE FROM match_queue WHERE client_id = ?')->execute([$clientId]);
            send_json(200, ['ok' => true, 'banned' => true, 'counts' => $counts]);
        }

        // Find active room (or specifically queried room to detect close)
        $room = null;
        if ($roomIdParam !== '') {
            $stmt = $pdo->prepare(
                'SELECT * FROM chat_rooms WHERE room_id = ? AND (venter_client_id = ? OR listener_client_id = ?) LIMIT 1'
            );
            $stmt->execute([$roomIdParam, $clientId, $clientId]);
            $room = $stmt->fetch() ?: null;
        }
        if (!$room) {
            $stmt = $pdo->prepare(
                "SELECT * FROM chat_rooms WHERE status = 'active' AND (venter_client_id = ? OR listener_client_id = ?) ORDER BY created_at DESC LIMIT 1"
            );
            $stmt->execute([$clientId, $clientId]);
            $room = $stmt->fetch() ?: null;
        }

        if (!$room) {
            $inQueue = $pdo->prepare('SELECT 1 FROM match_queue WHERE client_id = ? LIMIT 1');
            $inQueue->execute([$clientId]);
            send_json(200, [
                'ok' => true,
                'counts' => $counts,
                'inQueue' => (bool)$inQueue->fetchColumn(),
                'session' => null,
            ]);
        }

        $isVenter = $room['venter_client_id'] === $clientId;
        if ($room['status'] === 'active') {
            $col = $isVenter ? 'venter_last_seen' : 'listener_last_seen';
            $pdo->prepare("UPDATE chat_rooms SET {$col} = NOW() WHERE room_id = ?")->execute([$room['room_id']]);
            $room[$col] = date('Y-m-d H:i:s');
        }

        $view = build_session_view($room, $clientId, $cfg['room_grace_sec']);

        // Auto-close if partner exceeded 60s grace timeout
        if ($room['status'] === 'active' && $view['partnerTimedOut']) {
            close_room_ephemeral($pdo, $room['room_id'], 'timeout');
            $view['status'] = 'closed';
            $view['closedReason'] = 'timeout';
        }

        $messages = [];
        if ($view['status'] === 'active') {
            $mStmt = $pdo->prepare(
                'SELECT id, sender_client_id, kind, empathy_id, text, time_str FROM chat_messages WHERE room_id = ? AND id > ? ORDER BY id ASC LIMIT 100'
            );
            $mStmt->execute([$room['room_id'], $afterId]);
            foreach ($mStmt->fetchAll() as $m) {
                $messages[] = format_message_for_viewer($m, $clientId, $view['partnerPersona']);
            }
        }

        send_json(200, [
            'ok' => true,
            'counts' => $counts,
            'session' => $view,
            'messages' => $messages,
        ]);
    }

    // --- Chat: Send Message ---
    if ($method === 'POST' && $path === '/api/chat/message') {
        $clientId = get_client_id();
        $body = read_json_body();
        $roomId = trim((string)($body['roomId'] ?? ''));
        $text = trim((string)($body['text'] ?? ''));

        if ($text === '') {
            send_json(400, ['ok' => false, 'error' => 'EMPTY_MESSAGE']);
        }
        $clipped = mb_substr($text, 0, 1000);

        $stmt = $pdo->prepare(
            "SELECT * FROM chat_rooms WHERE room_id = ? AND status = 'active' AND (venter_client_id = ? OR listener_client_id = ?) LIMIT 1"
        );
        $stmt->execute([$roomId, $clientId, $clientId]);
        $room = $stmt->fetch();
        if (!$room) {
            send_json(404, ['ok' => false, 'error' => 'ROOM_NOT_FOUND']);
        }

        // Rate limit: max 8 messages per 3 seconds
        $rateStmt = $pdo->prepare(
            'SELECT COUNT(*) FROM chat_messages WHERE room_id = ? AND sender_client_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 3 SECOND)'
        );
        $rateStmt->execute([$roomId, $clientId]);
        if ((int)$rateStmt->fetchColumn() >= 8) {
            send_json(429, ['ok' => false, 'error' => 'RATE_LIMITED']);
        }

        $timeStr = thai_time_now();
        $pdo->prepare(
            "INSERT INTO chat_messages (room_id, sender_client_id, kind, text, time_str) VALUES (?, ?, 'chat', ?, ?)"
        )->execute([$roomId, $clientId, $clipped, $timeStr]);
        $msgId = (int)$pdo->lastInsertId();

        // Clear typing indicator on send
        $typingCol = ($room['venter_client_id'] === $clientId) ? 'venter_typing_until' : 'listener_typing_until';
        $pdo->prepare("UPDATE chat_rooms SET {$typingCol} = NULL WHERE room_id = ?")->execute([$roomId]);

        send_json(200, [
            'ok' => true,
            'message' => [
                'id' => (string)$msgId,
                'numericId' => $msgId,
                'sender' => 'me',
                'text' => $clipped,
                'timestamp' => $timeStr,
            ],
        ]);
    }

    // --- Chat: Typing Heartbeat ---
    if ($method === 'POST' && $path === '/api/chat/typing') {
        $clientId = get_client_id();
        $body = read_json_body();
        $roomId = trim((string)($body['roomId'] ?? ''));
        $isTyping = (bool)($body['isTyping'] ?? false);

        $stmt = $pdo->prepare(
            "SELECT venter_client_id FROM chat_rooms WHERE room_id = ? AND status = 'active' AND (venter_client_id = ? OR listener_client_id = ?) LIMIT 1"
        );
        $stmt->execute([$roomId, $clientId, $clientId]);
        $row = $stmt->fetch();
        if ($row) {
            $col = ($row['venter_client_id'] === $clientId) ? 'venter_typing_until' : 'listener_typing_until';
            if ($isTyping) {
                $pdo->prepare("UPDATE chat_rooms SET {$col} = DATE_ADD(NOW(), INTERVAL 3 SECOND) WHERE room_id = ?")->execute([$roomId]);
            } else {
                $pdo->prepare("UPDATE chat_rooms SET {$col} = NULL WHERE room_id = ?")->execute([$roomId]);
            }
        }
        send_json(200, ['ok' => true]);
    }

    // --- Chat: Quick Empathy ---
    if ($method === 'POST' && $path === '/api/chat/empathy') {
        $clientId = get_client_id();
        $body = read_json_body();
        $roomId = trim((string)($body['roomId'] ?? ''));
        $actionId = trim((string)($body['actionId'] ?? ''));
        $action = EMPATHY_ACTIONS[$actionId] ?? null;

        if (!$action) {
            send_json(400, ['ok' => false, 'error' => 'INVALID_EMPATHY']);
        }
        $stmt = $pdo->prepare(
            "SELECT * FROM chat_rooms WHERE room_id = ? AND status = 'active' AND (venter_client_id = ? OR listener_client_id = ?) LIMIT 1"
        );
        $stmt->execute([$roomId, $clientId, $clientId]);
        $room = $stmt->fetch();
        if (!$room) {
            send_json(404, ['ok' => false, 'error' => 'ROOM_NOT_FOUND']);
        }

        $timeStr = thai_time_now();
        $pdo->prepare(
            "INSERT INTO chat_messages (room_id, sender_client_id, kind, empathy_id, text, time_str) VALUES (?, ?, 'empathy', ?, ?, ?)"
        )->execute([$roomId, $clientId, $action['id'], $action['systemText'], $timeStr]);
        $msgId = (int)$pdo->lastInsertId();

        send_json(200, [
            'ok' => true,
            'event' => [
                'id' => (string)$msgId,
                'numericId' => $msgId,
                'sender' => 'empathy',
                'text' => 'คุณ' . $action['systemText'],
                'timestamp' => $timeStr,
            ],
            'glow' => [
                'id' => $action['id'] . '-' . $msgId,
                'color' => $action['glowColor'],
                'label' => $action['label'],
            ],
        ]);
    }

    // --- Room: Report Partner ---
    if ($method === 'POST' && $path === '/api/room/report') {
        $clientId = get_client_id();
        $body = read_json_body();
        $roomId = trim((string)($body['roomId'] ?? ''));
        $reasonId = trim((string)($body['reasonId'] ?? ''));
        $note = mb_substr(trim((string)($body['note'] ?? '')), 0, 240);

        if (!isset(REPORT_REASONS[$reasonId])) {
            send_json(400, ['ok' => false, 'error' => 'INVALID_REASON']);
        }

        $stmt = $pdo->prepare(
            'SELECT * FROM chat_rooms WHERE room_id = ? AND (venter_client_id = ? OR listener_client_id = ?) LIMIT 1'
        );
        $stmt->execute([$roomId, $clientId, $clientId]);
        $room = $stmt->fetch();
        if (!$room) {
            send_json(404, ['ok' => false, 'error' => 'ROOM_NOT_FOUND']);
        }

        $isVenter = $room['venter_client_id'] === $clientId;
        $reporterId = $isVenter ? $room['venter_user_id'] : $room['listener_user_id'];
        $targetId = $isVenter ? $room['listener_user_id'] : $room['venter_user_id'];
        $targetClientId = $isVenter ? $room['listener_client_id'] : $room['venter_client_id'];

        $pdo->beginTransaction();
        try {
            $pdo->prepare('INSERT IGNORE INTO blocked_pairs (pair_key) VALUES (?)')
                ->execute([make_pair_key($reporterId, $targetId)]);

            $repId = 'rep_' . bin2hex(random_bytes(5));
            $pdo->prepare(
                'INSERT INTO reports (id, target_id, reporter_id, reason_id, reason_label, note, dismissed) VALUES (?, ?, ?, ?, ?, ?, 0)'
            )->execute([$repId, $targetId, $reporterId, $reasonId, REPORT_REASONS[$reasonId], $note]);

            $cntStmt = $pdo->prepare('SELECT COUNT(DISTINCT reporter_id) FROM reports WHERE target_id = ? AND dismissed = 0');
            $cntStmt->execute([$targetId]);
            $strikes = (int)$cntStmt->fetchColumn();

            $targetBanned = false;
            if ($strikes >= $cfg['ban_threshold']) {
                $banReason = sprintf('ถูกรายงานสะสมครบ %d ครั้ง (%s)', $strikes, REPORT_REASONS[$reasonId]);
                $pdo->prepare(
                    "INSERT INTO bans (target_id, reason, banned_by) VALUES (?, ?, 'auto')
                     ON DUPLICATE KEY UPDATE reason = VALUES(reason), banned_by = 'auto', created_at = NOW()"
                )->execute([$targetId, $banReason]);
                $pdo->prepare('DELETE FROM match_queue WHERE user_id = ? OR client_id = ?')->execute([$targetId, $targetClientId]);
                $targetBanned = true;
            }

            close_room_ephemeral($pdo, $roomId, 'partner_left');
            $pdo->commit();

            send_json(200, ['ok' => true, 'targetBanned' => $targetBanned, 'strikeCount' => $strikes]);
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            throw $e;
        }
    }

    // --- Room: Close ---
    if ($method === 'POST' && $path === '/api/room/close') {
        $clientId = get_client_id();
        $body = read_json_body();
        $roomId = trim((string)($body['roomId'] ?? ''));

        if ($roomId !== '') {
            $stmt = $pdo->prepare(
                'SELECT room_id FROM chat_rooms WHERE room_id = ? AND (venter_client_id = ? OR listener_client_id = ?) LIMIT 1'
            );
            $stmt->execute([$roomId, $clientId, $clientId]);
            if ($stmt->fetchColumn()) {
                close_room_ephemeral($pdo, $roomId, 'partner_left');
            }
        }
        send_json(200, ['ok' => true]);
    }

    // --- Admin API ---
    if (str_starts_with($path, '/api/admin/')) {
        require_admin($cfg);

        if ($method === 'GET' && $path === '/api/admin/overview') {
            $counts = get_queue_counts($pdo, $cfg['queue_stale_sec']);
            $activeRooms = (int)$pdo->query("SELECT COUNT(*) FROM chat_rooms WHERE status = 'active'")->fetchColumn();
            $activeReports = (int)$pdo->query('SELECT COUNT(*) FROM reports WHERE dismissed = 0')->fetchColumn();
            $activeBans = (int)$pdo->query('SELECT COUNT(*) FROM bans')->fetchColumn();
            $blockedPairs = (int)$pdo->query('SELECT COUNT(*) FROM blocked_pairs')->fetchColumn();

            $bans = array_map(
                fn($r) => [
                    'targetId' => $r['target_id'],
                    'reason' => $r['reason'],
                    'bannedBy' => $r['banned_by'],
                    'createdAt' => $r['created_at'],
                ],
                $pdo->query('SELECT target_id, reason, banned_by, created_at FROM bans ORDER BY created_at DESC LIMIT 100')->fetchAll()
            );

            $reports = array_map(
                fn($r) => [
                    'id' => $r['id'],
                    'targetId' => $r['target_id'],
                    'reporterId' => $r['reporter_id'],
                    'reasonId' => $r['reason_id'],
                    'reasonLabel' => $r['reason_label'],
                    'note' => $r['note'],
                    'dismissed' => (bool)$r['dismissed'],
                    'isBanned' => (bool)$r['is_banned'],
                    'activeStrikes' => (int)$r['active_strikes'],
                    'createdAt' => $r['created_at'],
                ],
                $pdo->query(
                    'SELECT r.*, CASE WHEN b.target_id IS NOT NULL THEN 1 ELSE 0 END AS is_banned,
                     (SELECT COUNT(DISTINCT r2.reporter_id) FROM reports r2 WHERE r2.target_id = r.target_id AND r2.dismissed = 0) AS active_strikes
                     FROM reports r LEFT JOIN bans b ON b.target_id = r.target_id
                     ORDER BY r.created_at DESC LIMIT 100'
                )->fetchAll()
            );

            send_json(200, [
                'ok' => true,
                'live' => ['activeRooms' => $activeRooms, 'queues' => $counts],
                'stats' => ['activeReports' => $activeReports, 'activeBans' => $activeBans, 'blockedPairs' => $blockedPairs],
                'bans' => $bans,
                'recentReports' => $reports,
            ], true);
        }

        if ($method === 'POST' && $path === '/api/admin/ban') {
            $body = read_json_body();
            $targetId = mb_substr(trim((string)($body['targetId'] ?? '')), 0, 128);
            if ($targetId === '') send_json(400, ['ok' => false, 'error' => 'TARGET_REQUIRED'], true);
            $reason = mb_substr(trim((string)($body['reason'] ?? 'ระงับโดยผู้ดูแลระบบ')), 0, 240);

            $pdo->prepare(
                "INSERT INTO bans (target_id, reason, banned_by) VALUES (?, ?, 'admin')
                 ON DUPLICATE KEY UPDATE reason = VALUES(reason), banned_by = 'admin', created_at = NOW()"
            )->execute([$targetId, $reason]);

            // Kick from queue & close any active rooms
            $pdo->prepare('DELETE FROM match_queue WHERE user_id = ? OR client_id = ?')->execute([$targetId, $targetId]);
            $rooms = $pdo->prepare(
                "SELECT room_id FROM chat_rooms WHERE status = 'active' AND (venter_user_id = ? OR listener_user_id = ? OR venter_client_id = ? OR listener_client_id = ?)"
            );
            $rooms->execute([$targetId, $targetId, $targetId, $targetId]);
            foreach ($rooms->fetchAll(PDO::FETCH_COLUMN) as $rid) {
                close_room_ephemeral($pdo, (string)$rid, 'admin_ban');
            }
            send_json(200, ['ok' => true, 'targetId' => $targetId], true);
        }

        if ($method === 'POST' && $path === '/api/admin/unban') {
            $body = read_json_body();
            $targetId = trim((string)($body['targetId'] ?? ''));
            if ($targetId === '') send_json(400, ['ok' => false, 'error' => 'TARGET_REQUIRED'], true);
            $pdo->prepare('DELETE FROM bans WHERE target_id = ?')->execute([$targetId]);
            $pdo->prepare('UPDATE reports SET dismissed = 1 WHERE target_id = ? AND dismissed = 0')->execute([$targetId]);
            send_json(200, ['ok' => true, 'targetId' => $targetId], true);
        }

        if ($method === 'POST' && $path === '/api/admin/reports/dismiss') {
            $body = read_json_body();
            $reportId = trim((string)($body['reportId'] ?? ''));
            if ($reportId === '') send_json(400, ['ok' => false, 'error' => 'REPORT_ID_REQUIRED'], true);
            $pdo->prepare('UPDATE reports SET dismissed = 1 WHERE id = ?')->execute([$reportId]);
            send_json(200, ['ok' => true], true);
        }

        send_json(404, ['ok' => false, 'error' => 'NOT_FOUND'], true);
    }

    send_json(404, ['ok' => false, 'error' => 'ENDPOINT_NOT_FOUND']);
} catch (PDOException $e) {
    send_json(503, [
        'ok' => false,
        'error' => 'DB_CONNECTION_ERROR',
        'hint' => 'กรุณาเปิด MySQL ใน XAMPP Control Panel (127.0.0.1:3306)',
    ]);
} catch (Throwable $e) {
    send_json(500, ['ok' => false, 'error' => 'INTERNAL_ERROR']);
}
