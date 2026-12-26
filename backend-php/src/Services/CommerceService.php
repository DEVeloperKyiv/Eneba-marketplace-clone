<?php
declare(strict_types=1);

namespace Marketplace\Services;

use PDO;
use RuntimeException;

final class CommerceService
{
    public function __construct(private readonly PDO $db, private readonly BlockService $blocks)
    {
    }

    public function getProductBySlug(string $slug): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT p.*, MIN(o.price_cents) AS lowest_price_cents, COUNT(o.id) AS offer_count,
                    (SELECT o2.id FROM offers o2 WHERE o2.product_id = p.id AND o2.stock_qty > 0 ORDER BY o2.price_cents ASC LIMIT 1) AS lowest_offer_id
             FROM products p
             JOIN offers o ON o.product_id = p.id AND o.stock_qty > 0
             WHERE p.slug = :slug
             GROUP BY p.id'
        );
        $stmt->execute([':slug' => $slug]);
        $row = $stmt->fetch();
        if (!$row) {
            return null;
        }

        $product = $this->blocks->mapProductCard($row);

        $offersStmt = $this->db->prepare(
            'SELECT id, seller_name, seller_rating, completed_orders, price_cents, stock_qty, is_instant
             FROM offers WHERE product_id = :pid AND stock_qty > 0 ORDER BY price_cents ASC'
        );
        $offersStmt->execute([':pid' => $product['id']]);
        $product['offers'] = array_map(static fn(array $o): array => [
            'id' => (int) $o['id'],
            'sellerName' => $o['seller_name'],
            'sellerRating' => (float) $o['seller_rating'],
            'completedOrders' => (int) $o['completed_orders'],
            'priceCents' => (int) $o['price_cents'],
            'stockQty' => (int) $o['stock_qty'],
            'isInstant' => (bool) $o['is_instant'],
        ], $offersStmt->fetchAll());

        $product['publisher'] = $row['publisher'];
        $product['releaseYear'] = (int) $row['release_year'];
        $product['summary'] = $row['summary'];
        $product['description'] = $row['description'];
        $product['activationSteps'] = json_decode($row['activation_steps'], true) ?: [];
        $product['systemRequirements'] = $row['system_requirements'];

        return $product;
    }

    public function search(array $query): array
    {
        $conditions = [];
        $params = [];

        if (!empty($query['q'])) {
            $term = '%' . trim((string) $query['q']) . '%';
            $conditions[] = '(p.title LIKE :q1 OR p.publisher LIKE :q2 OR p.platform LIKE :q3 OR p.category LIKE :q4)';
            $params[':q1'] = $term;
            $params[':q2'] = $term;
            $params[':q3'] = $term;
            $params[':q4'] = $term;
        }
        foreach (['platform' => 'p.platform', 'region' => 'p.region', 'category' => 'p.category', 'type' => 'p.product_type'] as $key => $col) {
            if (!empty($query[$key]) && $query[$key] !== 'all') {
                $conditions[] = "$col = :$key";
                $params[":$key"] = (string) $query[$key];
            }
        }
        if (($query['deals'] ?? '') === '1') {
            $conditions[] = 'p.is_deal = 1';
        }

        $where = $conditions ? 'WHERE ' . implode(' AND ', $conditions) : '';
        $orderBy = match ($query['sort'] ?? 'best_selling') {
            'price_asc' => 'MIN(o.price_cents) ASC',
            'price_desc' => 'MIN(o.price_cents) DESC',
            'discount_desc' => '(CAST(p.msrp_cents - MIN(o.price_cents) AS REAL) / p.msrp_cents) DESC',
            'rating_desc' => 'p.rating_avg DESC',
            default => 'p.sold_count DESC',
        };

        $sql = "SELECT p.*, MIN(o.price_cents) AS lowest_price_cents, COUNT(o.id) AS offer_count,
                       (SELECT o2.id FROM offers o2 WHERE o2.product_id = p.id AND o2.stock_qty > 0 ORDER BY o2.price_cents ASC LIMIT 1) AS lowest_offer_id
                FROM products p
                JOIN offers o ON o.product_id = p.id AND o.stock_qty > 0
                $where
                GROUP BY p.id
                ORDER BY $orderBy";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $items = array_map([$this->blocks, 'mapProductCard'], $stmt->fetchAll());

        return ['items' => $items, 'total' => count($items)];
    }

    public function generateLicenseKey(): string
    {
        $alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $len = strlen($alphabet);
        $groups = [];
        for ($g = 0; $g < 4; $g++) {
            $seg = '';
            for ($i = 0; $i < 5; $i++) {
                $seg .= $alphabet[random_int(0, $len - 1)];
            }
            $groups[] = $seg;
        }
        return implode('-', $groups);
    }

    public function register(string $email, string $displayName, string $password): array
    {
        $normalized = strtolower(trim($email));
        if (!filter_var($normalized, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('Enter a valid email address.');
        }
        if (strlen($password) < 8) {
            throw new RuntimeException('Password must be at least 8 characters.');
        }
        $hash = password_hash($password, PASSWORD_BCRYPT);
        $stmt = $this->db->prepare('INSERT INTO users (email, display_name, password_hash) VALUES (:email, :name, :hash)');
        $stmt->execute([':email' => $normalized, ':name' => trim($displayName), ':hash' => $hash]);
        $userId = (int) $this->db->lastInsertId();
        return ['userId' => $userId, 'token' => $this->issueSession($userId)];
    }

    public function login(string $email, string $password): array
    {
        $stmt = $this->db->prepare('SELECT id, email, display_name, password_hash FROM users WHERE email = :email');
        $stmt->execute([':email' => strtolower(trim($email))]);
        $user = $stmt->fetch();
        if (!$user || !password_verify($password, (string) $user['password_hash'])) {
            throw new RuntimeException('Invalid email or password.');
        }
        return [
            'user' => ['id' => (int) $user['id'], 'email' => $user['email'], 'displayName' => $user['display_name']],
            'token' => $this->issueSession((int) $user['id']),
        ];
    }

    private function issueSession(int $userId): string
    {
        $token = bin2hex(random_bytes(32));
        $expires = gmdate('Y-m-d\TH:i:s\Z', time() + 7 * 86400);
        $stmt = $this->db->prepare('INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (:uid, :thash, :exp)');
        $stmt->execute([':uid' => $userId, ':thash' => hash('sha256', $token), ':exp' => $expires]);
        return $token;
    }

    public function authenticate(?string $bearerToken): ?array
    {
        if (!$bearerToken || strlen($bearerToken) < 16) {
            return null;
        }
        $stmt = $this->db->prepare(
            'SELECT u.id, u.email, u.display_name, s.expires_at
             FROM sessions s JOIN users u ON u.id = s.user_id
             WHERE s.token_hash = :thash'
        );
        $stmt->execute([':thash' => hash('sha256', $bearerToken)]);
        $row = $stmt->fetch();
        if (!$row || strtotime((string) $row['expires_at']) < time()) {
            return null;
        }
        return ['id' => (int) $row['id'], 'email' => $row['email'], 'displayName' => $row['display_name']];
    }
}
