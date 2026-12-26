import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { generateLicenseKey, hashPassword, hashToken, verifyPassword } from './db.ts';

export interface ProductCardDto {
  id: number;
  slug: string;
  title: string;
  platform: string;
  region: string;
  category: string;
  productType: string;
  imageUrl: string | null;
  artTheme: string;
  artAccent: string;
  msrpCents: number;
  lowestPriceCents: number;
  discountPct: number;
  cashbackPct: number;
  cashbackCents: number;
  offerCount: number;
  lowestOfferId: number;
  soldCount: number;
  ratingAvg: number;
  ratingCount: number;
  isDeal: boolean;
  isBestSeller: boolean;
  isGiftCard: boolean;
}

export interface ProductDetailDto extends ProductCardDto {
  publisher: string;
  releaseYear: number;
  summary: string;
  description: string;
  activationSteps: string[];
  systemRequirements: string;
  offers: Array<{
    id: number;
    sellerName: string;
    sellerRating: number;
    completedOrders: number;
    priceCents: number;
    stockQty: number;
    isInstant: boolean;
  }>;
  related: ProductCardDto[];
}

export interface HomepageBlockDescriptor {
  id: number;
  blockKey: string;
  blockType: string;
  title: string;
  subtitle: string;
  endpoint: string;
  viewAllLabel: string;
  viewAllQuery: string;
  sortOrder: number;
}

export interface BannerDto {
  id: number;
  slug: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaTarget: string;
  secondaryLabel: string;
  secondaryTarget: string;
  imageUrl: string;
  accentLabel: string;
}

export interface CategoryDto {
  id: number;
  slug: string;
  name: string;
  description: string;
  itemCount: number;
  queryParam: string;
  queryValue: string;
  paletteFrom: string;
  paletteTo: string;
  iconKey: string;
}

export interface AuthUserDto {
  id: number;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface CartSummaryDto {
  items: Array<{
    id: number;
    productId: number;
    productSlug: string;
    productTitle: string;
    platform: string;
    region: string;
    imageUrl: string | null;
    artTheme: string;
    artAccent: string;
    offerId: number;
    sellerName: string;
    unitPriceCents: number;
    msrpCents: number;
    cashbackPct: number;
    stockQty: number;
    quantity: number;
    lineTotalCents: number;
  }>;
  itemCount: number;
  subtotalCents: number;
  serviceFeeCents: number;
  cashbackCents: number;
  totalCents: number;
}

export interface OrderDto {
  id: number;
  orderNumber: string;
  buyerEmail: string;
  paymentMethod: string;
  paymentReference: string;
  subtotalCents: number;
  serviceFeeCents: number;
  totalCents: number;
  cashbackCents: number;
  status: string;
  createdAt: string;
  items: Array<{
    id: number;
    productId: number;
    productTitle: string;
    platform: string;
    region: string;
    sellerName: string;
    unitPriceCents: number;
    quantity: number;
    licenseKeys: string[];
  }>;
}

function mapProductCardRow(row: Record<string, unknown>): ProductCardDto {
  const msrpCents = Number(row.msrp_cents);
  const lowestPriceCents = Number(row.lowest_price_cents ?? msrpCents);
  const cashbackPct = Number(row.cashback_pct ?? 0);
  const discountPct = msrpCents > lowestPriceCents ? Math.round(((msrpCents - lowestPriceCents) / msrpCents) * 100) : 0;
  const cashbackCents = Math.round((lowestPriceCents * cashbackPct) / 100);
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    platform: String(row.platform),
    region: String(row.region),
    category: String(row.category),
    productType: String(row.product_type),
    imageUrl: row.image_url ? String(row.image_url) : null,
    artTheme: String(row.art_theme),
    artAccent: String(row.art_accent),
    msrpCents,
    lowestPriceCents,
    discountPct,
    cashbackPct,
    cashbackCents,
    offerCount: Number(row.offer_count ?? 1),
    lowestOfferId: Number(row.lowest_offer_id ?? 0),
    soldCount: Number(row.sold_count ?? 0),
    ratingAvg: Number(row.rating_avg ?? 4.8),
    ratingCount: Number(row.rating_count ?? 0),
    isDeal: Boolean(row.is_deal),
    isBestSeller: Boolean(row.is_best_seller),
    isGiftCard: Boolean(row.is_gift_card),
  };
}

const PRODUCT_CARD_SELECT = `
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
`;

export function getHomepageLayout(db: DatabaseSync): HomepageBlockDescriptor[] {
  const rows = db
    .prepare(
      `SELECT id, block_key, block_type, title, subtitle, endpoint, view_all_label, view_all_query, sort_order
       FROM homepage_blocks
       WHERE is_active = 1
       ORDER BY sort_order ASC, id ASC`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    blockKey: String(r.block_key),
    blockType: String(r.block_type),
    title: String(r.title),
    subtitle: String(r.subtitle),
    endpoint: String(r.endpoint),
    viewAllLabel: String(r.view_all_label),
    viewAllQuery: String(r.view_all_query),
    sortOrder: Number(r.sort_order),
  }));
}

export function getBannersBlock(db: DatabaseSync): BannerDto[] {
  const rows = db
    .prepare(
      `SELECT id, slug, eyebrow, title, description, cta_label, cta_target, secondary_label, secondary_target, image_url, accent_label
       FROM banners
       WHERE is_active = 1
       ORDER BY sort_order ASC, id ASC`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    slug: String(r.slug),
    eyebrow: String(r.eyebrow),
    title: String(r.title),
    description: String(r.description),
    ctaLabel: String(r.cta_label),
    ctaTarget: String(r.cta_target),
    secondaryLabel: String(r.secondary_label),
    secondaryTarget: String(r.secondary_target),
    imageUrl: String(r.image_url),
    accentLabel: String(r.accent_label),
  }));
}

export function getBestSellersBlock(db: DatabaseSync): ProductCardDto[] {
  const rows = db
    .prepare(
      `${PRODUCT_CARD_SELECT}
       WHERE p.is_best_seller = 1 AND p.is_gift_card = 0
       GROUP BY p.id
       ORDER BY p.sold_count DESC
       LIMIT 6`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map(mapProductCardRow);
}

export function getDealsBlock(db: DatabaseSync): ProductCardDto[] {
  const rows = db
    .prepare(
      `${PRODUCT_CARD_SELECT}
       WHERE p.is_deal = 1
       GROUP BY p.id
       ORDER BY (CAST(p.msrp_cents - MIN(o.price_cents) AS REAL) / p.msrp_cents) DESC
       LIMIT 6`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map(mapProductCardRow);
}

export function getCategoriesBlock(db: DatabaseSync): CategoryDto[] {
  const rows = db
    .prepare(
      `SELECT id, slug, name, description, item_count, query_param, query_value, palette_from, palette_to, icon_key
       FROM categories
       ORDER BY sort_order ASC, id ASC`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: Number(r.id),
    slug: String(r.slug),
    name: String(r.name),
    description: String(r.description),
    itemCount: Number(r.item_count),
    queryParam: String(r.query_param),
    queryValue: String(r.query_value),
    paletteFrom: String(r.palette_from),
    paletteTo: String(r.palette_to),
    iconKey: String(r.icon_key),
  }));
}

export function getGiftCardsBlock(db: DatabaseSync): ProductCardDto[] {
  const rows = db
    .prepare(
      `${PRODUCT_CARD_SELECT}
       WHERE p.is_gift_card = 1
       GROUP BY p.id
       ORDER BY p.sold_count DESC
       LIMIT 4`,
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map(mapProductCardRow);
}

export function getProductBySlug(db: DatabaseSync, slug: string): ProductDetailDto | null {
  const row = db
    .prepare(
      `${PRODUCT_CARD_SELECT}
       WHERE p.slug = ?
       GROUP BY p.id`,
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) return null;

  const base = mapProductCardRow(row);
  const offersRows = db
    .prepare(
      `SELECT id, seller_name, seller_rating, completed_orders, price_cents, stock_qty, is_instant
       FROM offers
       WHERE product_id = ? AND stock_qty > 0
       ORDER BY price_cents ASC, seller_rating DESC`,
    )
    .all(base.id) as Array<Record<string, unknown>>;

  const relatedRows = db
    .prepare(
      `${PRODUCT_CARD_SELECT}
       WHERE p.id != ? AND (p.category = ? OR p.platform = ?)
       GROUP BY p.id
       ORDER BY p.sold_count DESC
       LIMIT 4`,
    )
    .all(base.id, base.category, base.platform) as Array<Record<string, unknown>>;

  let steps: string[] = [];
  try {
    const parsed = JSON.parse(String(row.activation_steps));
    if (Array.isArray(parsed)) steps = parsed.map((s) => String(s));
  } catch {
    steps = [];
  }

  return {
    ...base,
    publisher: String(row.publisher),
    releaseYear: Number(row.release_year),
    summary: String(row.summary),
    description: String(row.description),
    activationSteps: steps,
    systemRequirements: String(row.system_requirements),
    offers: offersRows.map((o) => ({
      id: Number(o.id),
      sellerName: String(o.seller_name),
      sellerRating: Number(o.seller_rating),
      completedOrders: Number(o.completed_orders),
      priceCents: Number(o.price_cents),
      stockQty: Number(o.stock_qty),
      isInstant: Boolean(o.is_instant),
    })),
    related: relatedRows.map(mapProductCardRow),
  };
}

export interface SearchFilters {
  q?: string;
  platform?: string;
  region?: string;
  category?: string;
  type?: string;
  dealsOnly?: boolean;
  minPriceCents?: number;
  maxPriceCents?: number;
  sort?: string;
}

export function searchProducts(db: DatabaseSync, filters: SearchFilters) {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (filters.q && filters.q.trim().length > 0) {
    const term = `%${filters.q.trim()}%`;
    conditions.push('(p.title LIKE ? OR p.publisher LIKE ? OR p.platform LIKE ? OR p.category LIKE ? OR p.summary LIKE ?)');
    params.push(term, term, term, term, term);
  }
  if (filters.platform && filters.platform !== 'all') {
    conditions.push('p.platform = ?');
    params.push(filters.platform);
  }
  if (filters.region && filters.region !== 'all') {
    conditions.push('p.region = ?');
    params.push(filters.region);
  }
  if (filters.category && filters.category !== 'all') {
    conditions.push('p.category = ?');
    params.push(filters.category);
  }
  if (filters.type && filters.type !== 'all') {
    conditions.push('p.product_type = ?');
    params.push(filters.type);
  }
  if (filters.dealsOnly) {
    conditions.push('p.is_deal = 1');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const havingConditions: string[] = [];
  if (typeof filters.minPriceCents === 'number' && Number.isFinite(filters.minPriceCents)) {
    havingConditions.push('MIN(o.price_cents) >= ?');
    params.push(filters.minPriceCents);
  }
  if (typeof filters.maxPriceCents === 'number' && Number.isFinite(filters.maxPriceCents)) {
    havingConditions.push('MIN(o.price_cents) <= ?');
    params.push(filters.maxPriceCents);
  }
  const havingClause = havingConditions.length > 0 ? `HAVING ${havingConditions.join(' AND ')}` : '';

  let orderBy = 'p.sold_count DESC';
  switch (filters.sort) {
    case 'price_asc':
      orderBy = 'MIN(o.price_cents) ASC';
      break;
    case 'price_desc':
      orderBy = 'MIN(o.price_cents) DESC';
      break;
    case 'discount_desc':
      orderBy = '(CAST(p.msrp_cents - MIN(o.price_cents) AS REAL) / p.msrp_cents) DESC';
      break;
    case 'rating_desc':
      orderBy = 'p.rating_avg DESC, p.rating_count DESC';
      break;
    case 'best_selling':
    default:
      orderBy = 'p.sold_count DESC';
      break;
  }

  const sql = `
    ${PRODUCT_CARD_SELECT}
    ${whereClause}
    GROUP BY p.id
    ${havingClause}
    ORDER BY ${orderBy}
  `;

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;

  const platforms = db.prepare('SELECT DISTINCT platform FROM products ORDER BY platform ASC').all() as Array<{ platform: string }>;
  const regions = db.prepare('SELECT DISTINCT region FROM products ORDER BY region ASC').all() as Array<{ region: string }>;
  const categories = db.prepare('SELECT DISTINCT category FROM products ORDER BY category ASC').all() as Array<{ category: string }>;

  return {
    items: rows.map(mapProductCardRow),
    total: rows.length,
    facets: {
      platforms: platforms.map((p) => p.platform),
      regions: regions.map((r) => r.region),
      categories: categories.map((c) => c.category),
    },
  };
}

// Auth services
export function createSession(db: DatabaseSync, userId: number): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)').run(userId, tokenHash, expiresAt);
  return rawToken;
}

export function getUserFromToken(db: DatabaseSync, token: string | undefined): AuthUserDto | null {
  if (!token || token.length < 16) return null;
  const tokenHash = hashToken(token);
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(tokenHash) as Record<string, unknown> | undefined;

  if (!row) return null;
  if (new Date(String(row.expires_at)).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return {
    id: Number(row.id),
    email: String(row.email),
    displayName: String(row.display_name),
    createdAt: String(row.created_at),
  };
}

export function registerUser(
  db: DatabaseSync,
  email: string,
  displayName: string,
  password: string,
  guestCartKey?: string,
): { user: AuthUserDto; token: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanName = displayName.trim();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid email address.');
  }
  if (cleanName.length < 2 || cleanName.length > 60) {
    throw new Error('Display name must be between 2 and 60 characters.');
  }
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    throw new Error('An account with this email already exists.');
  }

  const passwordHash = hashPassword(password);
  const result = db
    .prepare('INSERT INTO users (email, display_name, password_hash) VALUES (?, ?, ?)')
    .run(normalizedEmail, cleanName, passwordHash);

  const userId = Number(result.lastInsertRowid);
  if (guestCartKey) {
    mergeGuestCartIntoUser(db, guestCartKey, userId);
  }
  const token = createSession(db, userId);
  const user = getUserFromToken(db, token)!;
  return { user, token };
}

export function loginUser(
  db: DatabaseSync,
  email: string,
  password: string,
  guestCartKey?: string,
): { user: AuthUserDto; token: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const row = db
    .prepare('SELECT id, email, display_name, password_hash, created_at FROM users WHERE email = ?')
    .get(normalizedEmail) as Record<string, unknown> | undefined;

  if (!row || !verifyPassword(password, String(row.password_hash))) {
    throw new Error('Invalid email or password.');
  }

  const userId = Number(row.id);
  if (guestCartKey) {
    mergeGuestCartIntoUser(db, guestCartKey, userId);
  }
  const token = createSession(db, userId);
  return {
    user: {
      id: userId,
      email: String(row.email),
      displayName: String(row.display_name),
      createdAt: String(row.created_at),
    },
    token,
  };
}

export function logoutToken(db: DatabaseSync, token: string | undefined): void {
  if (!token) return;
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
}

// Cart services
function mergeGuestCartIntoUser(db: DatabaseSync, guestCartKey: string, userId: number): void {
  const guestRows = db
    .prepare(`SELECT id, product_id, offer_id, quantity FROM cart_items WHERE owner_type = 'guest' AND owner_key = ?`)
    .all(guestCartKey) as Array<{ id: number; product_id: number; offer_id: number; quantity: number }>;

  const userKey = String(userId);
  for (const item of guestRows) {
    const existing = db
      .prepare(`SELECT id, quantity FROM cart_items WHERE owner_type = 'user' AND owner_key = ? AND offer_id = ?`)
      .get(userKey, item.offer_id) as { id: number; quantity: number } | undefined;

    const offer = db.prepare('SELECT stock_qty FROM offers WHERE id = ?').get(item.offer_id) as { stock_qty: number } | undefined;
    if (!offer || offer.stock_qty <= 0) continue;

    if (existing) {
      const nextQty = Math.min(offer.stock_qty, existing.quantity + item.quantity);
      db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(nextQty, existing.id);
    } else {
      const clampedQty = Math.min(offer.stock_qty, item.quantity);
      db.prepare(
        `INSERT INTO cart_items (owner_type, owner_key, product_id, offer_id, quantity) VALUES ('user', ?, ?, ?, ?)`,
      ).run(userKey, item.product_id, item.offer_id, clampedQty);
    }
  }
  db.prepare(`DELETE FROM cart_items WHERE owner_type = 'guest' AND owner_key = ?`).run(guestCartKey);
}

export function getCartSummary(db: DatabaseSync, ownerType: 'user' | 'guest', ownerKey: string): CartSummaryDto {
  const rows = db
    .prepare(
      `SELECT
         c.id, c.quantity, c.offer_id, c.product_id,
         p.slug AS product_slug, p.title AS product_title, p.platform, p.region,
         p.image_url, p.art_theme, p.art_accent, p.msrp_cents, p.cashback_pct,
         o.seller_name, o.price_cents AS unit_price_cents, o.stock_qty
       FROM cart_items c
       JOIN products p ON p.id = c.product_id
       JOIN offers o ON o.id = c.offer_id
       WHERE c.owner_type = ? AND c.owner_key = ?
       ORDER BY c.created_at ASC, c.id ASC`,
    )
    .all(ownerType, ownerKey) as Array<Record<string, unknown>>;

  let subtotalCents = 0;
  let cashbackCents = 0;
  let itemCount = 0;

  const items = rows.map((r) => {
    const unitPriceCents = Number(r.unit_price_cents);
    const quantity = Number(r.quantity);
    const cashbackPct = Number(r.cashback_pct);
    const lineTotalCents = unitPriceCents * quantity;
    subtotalCents += lineTotalCents;
    cashbackCents += Math.round((lineTotalCents * cashbackPct) / 100);
    itemCount += quantity;

    return {
      id: Number(r.id),
      productId: Number(r.product_id),
      productSlug: String(r.product_slug),
      productTitle: String(r.product_title),
      platform: String(r.platform),
      region: String(r.region),
      imageUrl: r.image_url ? String(r.image_url) : null,
      artTheme: String(r.art_theme),
      artAccent: String(r.art_accent),
      offerId: Number(r.offer_id),
      sellerName: String(r.seller_name),
      unitPriceCents,
      msrpCents: Number(r.msrp_cents),
      cashbackPct,
      stockQty: Number(r.stock_qty),
      quantity,
      lineTotalCents,
    };
  });

  const serviceFeeCents = itemCount > 0 ? Math.min(299, Math.round(subtotalCents * 0.035) + 49) : 0;
  const totalCents = subtotalCents + serviceFeeCents;

  return {
    items,
    itemCount,
    subtotalCents,
    serviceFeeCents,
    cashbackCents,
    totalCents,
  };
}

export function addCartItem(
  db: DatabaseSync,
  ownerType: 'user' | 'guest',
  ownerKey: string,
  offerId: number,
  quantity: number,
): CartSummaryDto {
  const safeQty = Math.max(1, Math.min(10, Math.floor(quantity)));
  const offer = db
    .prepare('SELECT id, product_id, stock_qty FROM offers WHERE id = ?')
    .get(offerId) as { id: number; product_id: number; stock_qty: number } | undefined;

  if (!offer) throw new Error('Selected offer was not found.');
  if (offer.stock_qty <= 0) throw new Error('Selected offer is out of stock.');

  const existing = db
    .prepare('SELECT id, quantity FROM cart_items WHERE owner_type = ? AND owner_key = ? AND offer_id = ?')
    .get(ownerType, ownerKey, offerId) as { id: number; quantity: number } | undefined;

  if (existing) {
    const nextQty = Math.min(offer.stock_qty, Math.min(10, existing.quantity + safeQty));
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(nextQty, existing.id);
  } else {
    const clampedQty = Math.min(offer.stock_qty, safeQty);
    db.prepare(
      'INSERT INTO cart_items (owner_type, owner_key, product_id, offer_id, quantity) VALUES (?, ?, ?, ?, ?)',
    ).run(ownerType, ownerKey, offer.product_id, offerId, clampedQty);
  }

  return getCartSummary(db, ownerType, ownerKey);
}

export function updateCartItemQty(
  db: DatabaseSync,
  ownerType: 'user' | 'guest',
  ownerKey: string,
  itemId: number,
  quantity: number,
): CartSummaryDto {
  const row = db
    .prepare(
      `SELECT c.id, o.stock_qty
       FROM cart_items c
       JOIN offers o ON o.id = c.offer_id
       WHERE c.id = ? AND c.owner_type = ? AND c.owner_key = ?`,
    )
    .get(itemId, ownerType, ownerKey) as { id: number; stock_qty: number } | undefined;

  if (!row) throw new Error('Cart item not found.');

  if (quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE id = ?').run(row.id);
  } else {
    const nextQty = Math.min(row.stock_qty, Math.min(10, Math.floor(quantity)));
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(nextQty, row.id);
  }

  return getCartSummary(db, ownerType, ownerKey);
}

export function removeCartItem(db: DatabaseSync, ownerType: 'user' | 'guest', ownerKey: string, itemId: number): CartSummaryDto {
  db.prepare('DELETE FROM cart_items WHERE id = ? AND owner_type = ? AND owner_key = ?').run(itemId, ownerType, ownerKey);
  return getCartSummary(db, ownerType, ownerKey);
}

export function clearCart(db: DatabaseSync, ownerType: 'user' | 'guest', ownerKey: string): CartSummaryDto {
  db.prepare('DELETE FROM cart_items WHERE owner_type = ? AND owner_key = ?').run(ownerType, ownerKey);
  return getCartSummary(db, ownerType, ownerKey);
}

// Checkout & Order fulfillment
export function validateCheckout(db: DatabaseSync, userId: number): CartSummaryDto {
  const summary = getCartSummary(db, 'user', String(userId));
  if (summary.items.length === 0) {
    throw new Error('Cart is empty.');
  }
  for (const item of summary.items) {
    if (item.stockQty < item.quantity) {
      throw new Error(`Insufficient stock for ${item.productTitle}.`);
    }
  }
  return summary;
}

export function processPaymentAndFulfillOrder(
  db: DatabaseSync,
  user: AuthUserDto,
  paymentMethod: string,
  paymentLabel: string,
): OrderDto {
  const allowedMethods = new Set(['card', 'wallet', 'paypal']);
  if (!allowedMethods.has(paymentMethod)) {
    throw new Error('Select a valid payment method.');
  }

  db.exec('BEGIN IMMEDIATE;');
  try {
    const summary = validateCheckout(db, user.id);
    const orderNumber = `ENB-${new Date().getUTCFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const paymentRef = `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}${paymentLabel ? `-${paymentLabel.replace(/[^A-Za-z0-9]/g, '').slice(-4).toUpperCase()}` : ''}`;

    const orderInsert = db
      .prepare(
        `INSERT INTO orders (
          order_number, user_id, buyer_email, payment_method, payment_reference,
          subtotal_cents, service_fee_cents, total_cents, cashback_cents, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'fulfilled')`,
      )
      .run(
        orderNumber,
        user.id,
        user.email,
        paymentMethod,
        paymentRef,
        summary.subtotalCents,
        summary.serviceFeeCents,
        summary.totalCents,
        summary.cashbackCents,
      );

    const orderId = Number(orderInsert.lastInsertRowid);
    const insertOrderItem = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, offer_id, product_title, platform, region,
        seller_name, unit_price_cents, quantity, license_keys_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const decrementStock = db.prepare('UPDATE offers SET stock_qty = stock_qty - ? WHERE id = ? AND stock_qty >= ?');
    const incrementSold = db.prepare('UPDATE products SET sold_count = sold_count + ? WHERE id = ?');

    for (const item of summary.items) {
      const stockUpdate = decrementStock.run(item.quantity, item.offerId, item.quantity);
      if (Number(stockUpdate.changes) === 0) {
        throw new Error(`Stock changed for ${item.productTitle}. Please review cart.`);
      }
      incrementSold.run(item.quantity, item.productId);
      const keys: string[] = [];
      for (let i = 0; i < item.quantity; i += 1) {
        keys.push(generateLicenseKey());
      }
      insertOrderItem.run(
        orderId,
        item.productId,
        item.offerId,
        item.productTitle,
        item.platform,
        item.region,
        item.sellerName,
        item.unitPriceCents,
        item.quantity,
        JSON.stringify(keys),
      );
    }

    db.prepare(`DELETE FROM cart_items WHERE owner_type = 'user' AND owner_key = ?`).run(String(user.id));
    db.exec('COMMIT;');

    const created = getOrderByNumber(db, user.id, orderNumber);
    if (!created) throw new Error('Order creation failed.');
    return created;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

function hydrateOrderRow(db: DatabaseSync, row: Record<string, unknown>): OrderDto {
  const orderId = Number(row.id);
  const itemRows = db
    .prepare(
      `SELECT id, product_id, product_title, platform, region, seller_name, unit_price_cents, quantity, license_keys_json
       FROM order_items
       WHERE order_id = ?
       ORDER BY id ASC`,
    )
    .all(orderId) as Array<Record<string, unknown>>;

  return {
    id: orderId,
    orderNumber: String(row.order_number),
    buyerEmail: String(row.buyer_email),
    paymentMethod: String(row.payment_method),
    paymentReference: String(row.payment_reference),
    subtotalCents: Number(row.subtotal_cents),
    serviceFeeCents: Number(row.service_fee_cents),
    totalCents: Number(row.total_cents),
    cashbackCents: Number(row.cashback_cents),
    status: String(row.status),
    createdAt: String(row.created_at),
    items: itemRows.map((i) => {
      let licenseKeys: string[] = [];
      try {
        const parsed = JSON.parse(String(i.license_keys_json));
        if (Array.isArray(parsed)) licenseKeys = parsed.map((k) => String(k));
      } catch {
        licenseKeys = [];
      }
      return {
        id: Number(i.id),
        productId: Number(i.product_id),
        productTitle: String(i.product_title),
        platform: String(i.platform),
        region: String(i.region),
        sellerName: String(i.seller_name),
        unitPriceCents: Number(i.unit_price_cents),
        quantity: Number(i.quantity),
        licenseKeys,
      };
    }),
  };
}

export function getUserOrders(db: DatabaseSync, userId: number): OrderDto[] {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC')
    .all(userId) as Array<Record<string, unknown>>;

  return rows.map((row) => hydrateOrderRow(db, row));
}

export function getOrderByNumber(db: DatabaseSync, userId: number, orderNumber: string): OrderDto | null {
  const row = db
    .prepare('SELECT * FROM orders WHERE user_id = ? AND order_number = ?')
    .get(userId, orderNumber) as Record<string, unknown> | undefined;

  if (!row) return null;
  return hydrateOrderRow(db, row);
}
