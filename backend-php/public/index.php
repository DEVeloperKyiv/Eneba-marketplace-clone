<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/src/Config/Database.php';
require_once dirname(__DIR__) . '/src/Services/BlockService.php';
require_once dirname(__DIR__) . '/src/Services/CommerceService.php';

use Marketplace\Config\Database;
use Marketplace\Services\BlockService;
use Marketplace\Services\CommerceService;

header('Content-Type: application/json; charset=utf-8');

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigins = array_filter([getenv('ALLOWED_ORIGIN') ?: 'http://localhost:3000']);
if (in_array($origin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Cart-Id');
    header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$db = Database::connection();
$blocks = new BlockService($db);
$commerce = new CommerceService($db, $blocks);

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = json_decode((string) file_get_contents('php://input'), true) ?: [];

$authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
$bearer = str_starts_with($authHeader, 'Bearer ') ? trim(substr($authHeader, 7)) : null;

try {
    match (true) {
        $method === 'GET' && $uri === '/api/homepage/layout' => print json_encode(['blocks' => $blocks->getHomepageLayout(), 'source' => 'php-layout-service']),
        $method === 'GET' && $uri === '/api/blocks/banner' => print json_encode(['items' => $blocks->getBanners(), 'service' => 'php-banner-service']),
        $method === 'GET' && $uri === '/api/blocks/best-sellers' => print json_encode(['items' => $blocks->getBestSellers(), 'service' => 'php-best-sellers-service']),
        $method === 'GET' && $uri === '/api/blocks/deals' => print json_encode(['items' => $blocks->getDeals(), 'service' => 'php-deals-service']),
        $method === 'GET' && $uri === '/api/blocks/categories' => print json_encode(['items' => $blocks->getCategories(), 'service' => 'php-categories-service']),
        $method === 'GET' && $uri === '/api/blocks/gift-cards' => print json_encode(['items' => $blocks->getGiftCards(), 'service' => 'php-gift-cards-service']),
        $method === 'GET' && $uri === '/api/search' => print json_encode($commerce->search($_GET)),
        $method === 'GET' && preg_match('#^/api/products/([a-z0-9-]+)$#', $uri, $m) === 1 => (function () use ($commerce, $m): void {
            $product = $commerce->getProductBySlug($m[1]);
            if (!$product) {
                http_response_code(404);
                echo json_encode(['error' => 'Product not found.']);
                return;
            }
            echo json_encode(['product' => $product]);
        })(),
        $method === 'POST' && $uri === '/api/auth/register' => print json_encode($commerce->register((string) ($body['email'] ?? ''), (string) ($body['displayName'] ?? ''), (string) ($body['password'] ?? ''))),
        $method === 'POST' && $uri === '/api/auth/login' => print json_encode($commerce->login((string) ($body['email'] ?? ''), (string) ($body['password'] ?? ''))),
        $method === 'GET' && $uri === '/api/auth/me' => (function () use ($commerce, $bearer): void {
            $user = $commerce->authenticate($bearer);
            if (!$user) {
                http_response_code(401);
                echo json_encode(['error' => 'Authentication required.']);
                return;
            }
            echo json_encode(['user' => $user]);
        })(),
        default => (function (): void {
            http_response_code(404);
            echo json_encode(['error' => 'Route not found.']);
        })(),
    };
} catch (Throwable $e) {
    http_response_code(400);
    echo json_encode(['error' => $e->getMessage()]);
}
