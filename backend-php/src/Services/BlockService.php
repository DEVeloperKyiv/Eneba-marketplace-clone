<?php
declare(strict_types=1);

namespace Marketplace\Services;

use PDO;

final class BlockService
{
    private const PRODUCT_SELECT = '
        SELECT
            p.*,
            MIN(o.price_cents) AS lowest_price_cents,
            COUNT(o.id) AS offer_count,
            (
                SELECT o2.id
                FROM offers o2
                WHERE o2.product_id = p.id AND o2.stock_qty > 0
                ORDER BY o2.price_cents ASC, o2.id ASC
                LIMIT 1
            ) AS lowest_offer_id
        FROM products p
        JOIN offers o ON o.product_id = p.id AND o.stock_qty > 0
    ';

    public function __construct(private readonly PDO $db)
    {
    }

    public function getHomepageLayout(): array
    {
        $stmt = $this->db->query(
            'SELECT id, block_key, block_type, title, subtitle, endpoint, view_all_label, view_all_query, sort_order
             FROM homepage_blocks
             WHERE is_active = 1
             ORDER BY sort_order ASC, id ASC'
        );

        return array_map(static fn(array $r): array => [
            'id' => (int) $r['id'],
            'blockKey' => $r['block_key'],
            'blockType' => $r['block_type'],
            'title' => $r['title'],
            'subtitle' => $r['subtitle'],
            'endpoint' => $r['endpoint'],
            'viewAllLabel' => $r['view_all_label'],
            'viewAllQuery' => $r['view_all_query'],
            'sortOrder' => (int) $r['sort_order'],
        ], $stmt->fetchAll());
    }

    public function getBanners(): array
    {
        $stmt = $this->db->query(
            'SELECT id, slug, eyebrow, title, description, cta_label, cta_target, secondary_label, secondary_target, image_url, accent_label
             FROM banners
             WHERE is_active = 1
             ORDER BY sort_order ASC, id ASC'
        );

        return array_map(static fn(array $r): array => [
            'id' => (int) $r['id'],
            'slug' => $r['slug'],
            'eyebrow' => $r['eyebrow'],
            'title' => $r['title'],
            'description' => $r['description'],
            'ctaLabel' => $r['cta_label'],
            'ctaTarget' => $r['cta_target'],
            'secondaryLabel' => $r['secondary_label'],
            'secondaryTarget' => $r['secondary_target'],
            'imageUrl' => $r['image_url'],
            'accentLabel' => $r['accent_label'],
        ], $stmt->fetchAll());
    }

    public function getBestSellers(): array
    {
        $stmt = $this->db->query(
            self::PRODUCT_SELECT .
            ' WHERE p.is_best_seller = 1 AND p.is_gift_card = 0
              GROUP BY p.id
              ORDER BY p.sold_count DESC
              LIMIT 6'
        );
        return array_map([$this, 'mapProductCard'], $stmt->fetchAll());
    }

    public function getDeals(): array
    {
        $stmt = $this->db->query(
            self::PRODUCT_SELECT .
            ' WHERE p.is_deal = 1
              GROUP BY p.id
              ORDER BY (CAST(p.msrp_cents - MIN(o.price_cents) AS REAL) / p.msrp_cents) DESC
              LIMIT 6'
        );
        return array_map([$this, 'mapProductCard'], $stmt->fetchAll());
    }

    public function getCategories(): array
    {
        $stmt = $this->db->query(
            'SELECT id, slug, name, description, item_count, query_param, query_value, palette_from, palette_to, icon_key
             FROM categories
             ORDER BY sort_order ASC, id ASC'
        );

        return array_map(static fn(array $r): array => [
            'id' => (int) $r['id'],
            'slug' => $r['slug'],
            'name' => $r['name'],
            'description' => $r['description'],
            'itemCount' => (int) $r['item_count'],
            'queryParam' => $r['query_param'],
            'queryValue' => $r['query_value'],
            'paletteFrom' => $r['palette_from'],
            'paletteTo' => $r['palette_to'],
            'iconKey' => $r['icon_key'],
        ], $stmt->fetchAll());
    }

    public function getGiftCards(): array
    {
        $stmt = $this->db->query(
            self::PRODUCT_SELECT .
            ' WHERE p.is_gift_card = 1
              GROUP BY p.id
              ORDER BY p.sold_count DESC
              LIMIT 4'
        );
        return array_map([$this, 'mapProductCard'], $stmt->fetchAll());
    }

    public function mapProductCard(array $r): array
    {
        $msrp = (int) $r['msrp_cents'];
        $lowest = (int) ($r['lowest_price_cents'] ?? $msrp);
        $cashbackPct = (int) ($r['cashback_pct'] ?? 0);
        $discount = $msrp > $lowest ? (int) round((($msrp - $lowest) / $msrp) * 100) : 0;

        return [
            'id' => (int) $r['id'],
            'slug' => $r['slug'],
            'title' => $r['title'],
            'platform' => $r['platform'],
            'region' => $r['region'],
            'category' => $r['category'],
            'productType' => $r['product_type'],
            'imageUrl' => $r['image_url'] ?: null,
            'artTheme' => $r['art_theme'],
            'artAccent' => $r['art_accent'],
            'msrpCents' => $msrp,
            'lowestPriceCents' => $lowest,
            'discountPct' => $discount,
            'cashbackPct' => $cashbackPct,
            'cashbackCents' => (int) round(($lowest * $cashbackPct) / 100),
            'offerCount' => (int) ($r['offer_count'] ?? 1),
            'lowestOfferId' => (int) ($r['lowest_offer_id'] ?? 0),
            'soldCount' => (int) ($r['sold_count'] ?? 0),
            'ratingAvg' => (float) ($r['rating_avg'] ?? 4.8),
            'ratingCount' => (int) ($r['rating_count'] ?? 0),
            'isDeal' => (bool) $r['is_deal'],
            'isBestSeller' => (bool) $r['is_best_seller'],
            'isGiftCard' => (bool) $r['is_gift_card'],
        ];
    }
}
