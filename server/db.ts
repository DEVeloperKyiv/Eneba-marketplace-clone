import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const isVercel = Boolean(process.env.VERCEL);
const DATA_DIR = isVercel ? '/tmp' : path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'marketplace.sqlite');

let dbInstance: DatabaseSync | null = null;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateLicenseKey(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const groups: string[] = [];
  for (let g = 0; g < 4; g += 1) {
    let segment = '';
    const bytes = crypto.randomBytes(5);
    for (let i = 0; i < 5; i += 1) {
      segment += alphabet[bytes[i] % alphabet.length];
    }
    groups.push(segment);
  }
  return groups.join('-');
}

export function getDb(): DatabaseSync {
  if (dbInstance && (!isVercel || fs.existsSync(DB_PATH))) {
    return dbInstance;
  }

  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // Ignore close error if file was already removed on ephemeral /tmp
    }
    dbInstance = null;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  try {
    db.exec('PRAGMA journal_mode = WAL;');
  } catch {
    // Fall back to default journal mode if filesystem disallows WAL
  }
  db.exec('PRAGMA foreign_keys = ON;');

  initSchema(db);
  seedDatabase(db);

  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS homepage_blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      block_key TEXT NOT NULL UNIQUE,
      block_type TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      endpoint TEXT NOT NULL,
      view_all_label TEXT NOT NULL DEFAULT '',
      view_all_query TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      eyebrow TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      cta_label TEXT NOT NULL,
      cta_target TEXT NOT NULL,
      secondary_label TEXT NOT NULL DEFAULT '',
      secondary_target TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL,
      accent_label TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      item_count INTEGER NOT NULL DEFAULT 0,
      query_param TEXT NOT NULL,
      query_value TEXT NOT NULL,
      palette_from TEXT NOT NULL,
      palette_to TEXT NOT NULL,
      icon_key TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      platform TEXT NOT NULL,
      region TEXT NOT NULL,
      category TEXT NOT NULL,
      product_type TEXT NOT NULL,
      publisher TEXT NOT NULL,
      release_year INTEGER NOT NULL,
      image_url TEXT,
      art_theme TEXT NOT NULL,
      art_accent TEXT NOT NULL,
      summary TEXT NOT NULL,
      description TEXT NOT NULL,
      activation_steps TEXT NOT NULL,
      system_requirements TEXT NOT NULL,
      msrp_cents INTEGER NOT NULL,
      cashback_pct INTEGER NOT NULL DEFAULT 5,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      is_deal INTEGER NOT NULL DEFAULT 0,
      is_gift_card INTEGER NOT NULL DEFAULT 0,
      sold_count INTEGER NOT NULL DEFAULT 0,
      rating_avg REAL NOT NULL DEFAULT 4.8,
      rating_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      seller_name TEXT NOT NULL,
      seller_rating REAL NOT NULL,
      completed_orders INTEGER NOT NULL,
      price_cents INTEGER NOT NULL,
      stock_qty INTEGER NOT NULL,
      is_instant INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_type TEXT NOT NULL,
      owner_key TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      offer_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (owner_type, owner_key, offer_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL,
      buyer_email TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      payment_reference TEXT NOT NULL,
      subtotal_cents INTEGER NOT NULL,
      service_fee_cents INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      cashback_cents INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'fulfilled',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      offer_id INTEGER NOT NULL,
      product_title TEXT NOT NULL,
      platform TEXT NOT NULL,
      region TEXT NOT NULL,
      seller_name TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      license_keys_json TEXT NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_platform ON products(platform);
    CREATE INDEX IF NOT EXISTS idx_offers_product ON offers(product_id);
    CREATE INDEX IF NOT EXISTS idx_cart_owner ON cart_items(owner_type, owner_key);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
  `);
}

function seedDatabase(db: DatabaseSync): void {
  const existingBlocks = db.prepare('SELECT COUNT(*) as cnt FROM homepage_blocks').get() as { cnt: number };
  if (existingBlocks.cnt > 0) return;

  const insertBlock = db.prepare(`
    INSERT INTO homepage_blocks (block_key, block_type, title, subtitle, endpoint, view_all_label, view_all_query, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertBlock.run('hero-banner', 'banner', 'Featured Campaigns', 'Curated storefront highlights served by the Banner service', '/api/blocks/banner', '', '', 1);
  insertBlock.run('best-sellers', 'product_grid', 'Best sellers', 'Top digital keys ranked by verified marketplace orders', '/api/blocks/best-sellers', 'See all best sellers', 'sort=best_selling', 2);
  insertBlock.run('categories', 'categories', 'Browse by category', 'Explore PC keys, console cards, subscriptions, and top-ups', '/api/blocks/categories', 'Browse full catalog', '', 3);
  insertBlock.run('hot-deals', 'product_grid', 'Daily deals', 'Deepest live discounts sourced from the Deals service', '/api/blocks/deals', 'View all deals', 'deals=1&sort=discount_desc', 4);
  insertBlock.run('gift-cards', 'product_grid', 'Gift cards & top-ups', 'Instant digital wallet codes for global gaming accounts', '/api/blocks/gift-cards', 'See all gift cards', 'type=gift_card', 5);

  const insertBanner = db.prepare(`
    INSERT INTO banners (slug, eyebrow, title, description, cta_label, cta_target, secondary_label, secondary_target, image_url, accent_label, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertBanner.run(
    'eclipse-season-sale',
    'Featured Release · Instant Delivery',
    'Crimson Odyssey: Eclipse Edition',
    'Compare verified sellers, lock the lowest regional price, and receive an activation key immediately after checkout.',
    'View product',
    '/product/crimson-odyssey',
    'Browse all deals',
    '/search?deals=1&sort=discount_desc',
    '/src/assets/images/hero_gaming_banner_1797846044602.jpg',
    'Save up to 48%',
    1,
  );
  insertBanner.run(
    'coop-weekend-spotlight',
    'Weekend Co-op Event',
    'Orbit Runners Squad Pack',
    'Four-player orbital drop action with cross-platform Steam keys verified for global activation.',
    'Explore key',
    '/product/orbit-runners',
    'Filter PC games',
    '/search?platform=Steam',
    '/src/assets/images/cover_orbit_runners_1797846044056.jpg',
    'Global Steam Key',
    2,
  );

  const insertCategory = db.prepare(`
    INSERT INTO categories (slug, name, description, item_count, query_param, query_value, palette_from, palette_to, icon_key, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertCategory.run('steam-keys', 'Steam Keys', 'PC games and expansions', 4120, 'platform', 'Steam', '#2e1078', '#190846', 'monitor', 1);
  insertCategory.run('console-keys', 'Console & Xbox', 'PlayStation, Xbox, and Switch', 1840, 'platform', 'Xbox', '#143f6b', '#0d1e42', 'gamepad', 2);
  insertCategory.run('action-rpg', 'Action & RPG', 'Open-world quests and co-op', 1530, 'category', 'Action RPG', '#4f177a', '#230b4a', 'sword', 3);
  insertCategory.run('racing-sim', 'Racing & Strategy', 'Grand strategy and motorsport', 890, 'category', 'Racing', '#1d3c58', '#121238', 'trophy', 4);
  insertCategory.run('gift-cards', 'Gift Cards', 'Wallet codes and subscriptions', 640, 'type', 'gift_card', '#4e2a84', '#1d0d47', 'gift', 5);
  insertCategory.run('indie-gems', 'Indie Picks', 'Hand-picked studio releases', 1270, 'category', 'Indie', '#15444d', '#141142', 'compass', 6);

  const products: Array<{
    slug: string;
    title: string;
    platform: string;
    region: string;
    category: string;
    product_type: string;
    publisher: string;
    release_year: number;
    image_url: string | null;
    art_theme: string;
    art_accent: string;
    summary: string;
    description: string;
    activation_steps: string[];
    system_requirements: string;
    msrp_cents: number;
    cashback_pct: number;
    is_best_seller: number;
    is_deal: number;
    is_gift_card: number;
    sold_count: number;
    rating_avg: number;
    rating_count: number;
    offers: Array<{ seller: string; rating: number; orders: number; price_cents: number; stock: number }>;
  }> = [
    {
      slug: 'crimson-odyssey',
      title: 'Crimson Odyssey',
      platform: 'Steam',
      region: 'GLOBAL',
      category: 'Action RPG',
      product_type: 'game_key',
      publisher: 'Valerion Interactive',
      release_year: 2026,
      image_url: '/src/assets/images/cover_crimson_odyssey_1797846043337.jpg',
      art_theme: 'linear-gradient(145deg, #2b1448 0%, #5c2a1b 100%)',
      art_accent: '#fad318',
      summary: 'Dark fantasy action RPG set across shattered eclipse citadels with seamless co-op boss raids.',
      description: 'Crimson Odyssey delivers deliberate melee combat, sprawling interconnected ruins, and build-defining relic crafting. Claim a verified Steam key for immediate preload and full global multiplayer access.',
      activation_steps: ['Open the Steam desktop client and sign in.', 'Select Games from the top bar, then Activate a Product on Steam.', 'Paste the delivered 20-character key from the order receipt.', 'Download and launch directly from the library.'],
      system_requirements: 'OS: Windows 10/11 64-bit · CPU: Intel i5-11400 / Ryzen 5 5600 · RAM: 16 GB · GPU: RTX 2060 / RX 6600 · Storage: 65 GB SSD',
      msrp_cents: 5999,
      cashback_pct: 10,
      is_best_seller: 1,
      is_deal: 1,
      is_gift_card: 0,
      sold_count: 14820,
      rating_avg: 4.9,
      rating_count: 3420,
      offers: [
        { seller: 'NordicKeyVault', rating: 99.4, orders: 42190, price_cents: 3149, stock: 28 },
        { seller: 'PixelGuild EU', rating: 98.7, orders: 19840, price_cents: 3299, stock: 16 },
        { seller: 'AtlasDigital', rating: 99.1, orders: 27400, price_cents: 3420, stock: 41 },
      ],
    },
    {
      slug: 'orbit-runners',
      title: 'Orbit Runners',
      platform: 'Steam',
      region: 'GLOBAL',
      category: 'Shooter',
      product_type: 'game_key',
      publisher: 'Helios Drop Studios',
      release_year: 2026,
      image_url: '/src/assets/images/cover_orbit_runners_1797846044056.jpg',
      art_theme: 'linear-gradient(145deg, #0d2b57 0%, #1d1148 100%)',
      art_accent: '#63e3b4',
      summary: 'High-tempo tactical four-player drop shooter across zero-gravity orbital stations and ice moons.',
      description: 'Coordinate extraction loads, jet-assist flanks, and orbital strikes across dynamic weekly sectors. Includes full online matchmaking and seasonal contract progressions.',
      activation_steps: ['Launch Steam and open the Games menu.', 'Choose Activate a Product on Steam.', 'Enter the license key issued after payment.', 'Install Orbit Runners and invite up to three squad mates.'],
      system_requirements: 'OS: Windows 10 64-bit · CPU: Intel i5-10400 · RAM: 16 GB · GPU: GTX 1660 Super · Storage: 48 GB SSD',
      msrp_cents: 3999,
      cashback_pct: 8,
      is_best_seller: 1,
      is_deal: 1,
      is_gift_card: 0,
      sold_count: 11290,
      rating_avg: 4.8,
      rating_count: 2150,
      offers: [
        { seller: 'HyperCode Store', rating: 99.2, orders: 31800, price_cents: 2279, stock: 34 },
        { seller: 'NordicKeyVault', rating: 99.4, orders: 42190, price_cents: 2390, stock: 12 },
      ],
    },
    {
      slug: 'apex-motorsport',
      title: 'Apex Motorsport: Nightline',
      platform: 'Xbox',
      region: 'GLOBAL',
      category: 'Racing',
      product_type: 'game_key',
      publisher: 'Tarmac Works',
      release_year: 2025,
      image_url: '/src/assets/images/cover_apex_motorsport_1797846043481.jpg',
      art_theme: 'linear-gradient(145deg, #1b2230 0%, #3d2415 100%)',
      art_accent: '#fad318',
      summary: 'Sim-cade mountain touge and rain-soaked circuit racing with full wheel and adaptive trigger tuning.',
      description: 'Master over 140 licensed chassis across dynamic weather mountain passes and international night circuits. Supports Xbox Play Anywhere on Series X|S and Windows PC.',
      activation_steps: ['Sign in to redeem.microsoft.com with the target Xbox account.', 'Paste the 20-character digital code.', 'Confirm redemption to add the license to the console library.'],
      system_requirements: 'Xbox Series X|S, Xbox One, or Windows 11 PC · Storage: 82 GB · Online multiplayer requires Game Pass Core',
      msrp_cents: 6999,
      cashback_pct: 12,
      is_best_seller: 1,
      is_deal: 1,
      is_gift_card: 0,
      sold_count: 9380,
      rating_avg: 4.7,
      rating_count: 1640,
      offers: [
        { seller: 'GameBridge Direct', rating: 98.9, orders: 24500, price_cents: 3649, stock: 19 },
        { seller: 'AtlasDigital', rating: 99.1, orders: 27400, price_cents: 3899, stock: 22 },
      ],
    },
    {
      slug: 'iron-frontier',
      title: 'Iron Frontier II',
      platform: 'Steam',
      region: 'EUROPE',
      category: 'Strategy',
      product_type: 'game_key',
      publisher: 'Bastion Strategy Group',
      release_year: 2025,
      image_url: '/src/assets/images/cover_iron_frontier_1797846045527.jpg',
      art_theme: 'linear-gradient(145deg, #422c14 0%, #1c103b 100%)',
      art_accent: '#f5b942',
      summary: 'Grand medieval diplomacy, logistics, and real-time siege warfare across three dynamic centuries.',
      description: 'Forge alliances, manage supply trains through winter passes, and command thousands of units in sweeping terrain-driven sieges. European Steam key with full Steam Workshop modding support.',
      activation_steps: ['Open Steam and click Add a Game.', 'Pick Activate a Product on Steam.', 'Paste the code from the Order and Key page.'],
      system_requirements: 'OS: Windows 10 64-bit · CPU: Intel i7-9700 · RAM: 16 GB · GPU: GTX 1070 · Storage: 40 GB',
      msrp_cents: 4999,
      cashback_pct: 7,
      is_best_seller: 1,
      is_deal: 0,
      is_gift_card: 0,
      sold_count: 8740,
      rating_avg: 4.9,
      rating_count: 1980,
      offers: [
        { seller: 'Kronos Keys', rating: 99.6, orders: 16300, price_cents: 2999, stock: 15 },
        { seller: 'PixelGuild EU', rating: 98.7, orders: 19840, price_cents: 3150, stock: 11 },
      ],
    },
    {
      slug: 'astral-hollow',
      title: 'Astral Hollow',
      platform: 'Steam',
      region: 'GLOBAL',
      category: 'Indie',
      product_type: 'game_key',
      publisher: 'Mosslamp Collective',
      release_year: 2025,
      image_url: '/src/assets/images/cover_astral_hollow_1797846046619.jpg',
      art_theme: 'linear-gradient(145deg, #0d3b38 0%, #2a124f 100%)',
      art_accent: '#63e3b4',
      summary: 'Hand-painted subterranean adventure uniting lantern puzzles, acoustic ambience, and vertical exploration.',
      description: 'Descend beneath the ancient viaducts to restore buried water shrines and uncover forgotten cartographers. Optimized for both desktop monitors and handheld PCs.',
      activation_steps: ['Open Steam client.', 'Navigate to Games → Activate a Product on Steam.', 'Redeem the issued digital key and download.'],
      system_requirements: 'OS: Windows 10 / SteamOS · CPU: Dual-core 2.8 GHz · RAM: 8 GB · GPU: DirectX 11 compatible · Storage: 12 GB',
      msrp_cents: 2499,
      cashback_pct: 10,
      is_best_seller: 1,
      is_deal: 1,
      is_gift_card: 0,
      sold_count: 12150,
      rating_avg: 4.9,
      rating_count: 4102,
      offers: [
        { seller: 'IndieHarbor', rating: 99.8, orders: 11200, price_cents: 1249, stock: 45 },
        { seller: 'HyperCode Store', rating: 99.2, orders: 31800, price_cents: 1325, stock: 30 },
      ],
    },
    {
      slug: 'veridian-chronicles',
      title: 'Veridian Chronicles',
      platform: 'PlayStation',
      region: 'GLOBAL',
      category: 'Action RPG',
      product_type: 'game_key',
      publisher: 'Solstice Games',
      release_year: 2026,
      image_url: null,
      art_theme: 'linear-gradient(150deg, #102a52 0%, #2a0f66 100%)',
      art_accent: '#fad318',
      summary: 'Turn-based tactical party saga featuring hand-illustrated sky archipelagos and branching factions.',
      description: 'Assemble a six-hero airship crew and shape floating trade republics across a 70-hour campaign. Digital code redeemable directly in the PlayStation Store.',
      activation_steps: ['Open PlayStation Store on console or browser.', 'Select Redeem Codes from the account menu.', 'Enter the key provided on the order confirmation screen.'],
      system_requirements: 'PlayStation 5 · Storage: 54 GB · DualSense adaptive triggers supported',
      msrp_cents: 5999,
      cashback_pct: 6,
      is_best_seller: 1,
      is_deal: 0,
      is_gift_card: 0,
      sold_count: 6820,
      rating_avg: 4.8,
      rating_count: 910,
      offers: [
        { seller: 'ConsolePort', rating: 98.5, orders: 15400, price_cents: 4290, stock: 14 },
        { seller: 'AtlasDigital', rating: 99.1, orders: 27400, price_cents: 4450, stock: 9 },
      ],
    },
    {
      slug: 'driftline-zero',
      title: 'Driftline Zero',
      platform: 'Steam',
      region: 'GLOBAL',
      category: 'Racing',
      product_type: 'game_key',
      publisher: 'Apex Vector',
      release_year: 2024,
      image_url: null,
      art_theme: 'linear-gradient(150deg, #3c144a 0%, #0e1e47 100%)',
      art_accent: '#ff8a4c',
      summary: 'Precision arcade rally sprint focused on split-second gravel drifts and global ghost leaderboards.',
      description: 'Built for pure flow-state time trials across 60 compact stages. Instant Steam license key with cloud saves and full controller support.',
      activation_steps: ['Open Steam and pick Activate a Product.', 'Paste the delivered license key.', 'Download and start chasing leaderboard splits.'],
      system_requirements: 'OS: Windows 10 · CPU: i5-8400 · RAM: 8 GB · GPU: GTX 1050 Ti · Storage: 18 GB',
      msrp_cents: 2999,
      cashback_pct: 15,
      is_best_seller: 0,
      is_deal: 1,
      is_gift_card: 0,
      sold_count: 5410,
      rating_avg: 4.7,
      rating_count: 740,
      offers: [
        { seller: 'NordicKeyVault', rating: 99.4, orders: 42190, price_cents: 1399, stock: 50 },
        { seller: 'IndieHarbor', rating: 99.8, orders: 11200, price_cents: 1480, stock: 22 },
      ],
    },
    {
      slug: 'starfall-protocol',
      title: 'Starfall Protocol',
      platform: 'Epic Games',
      region: 'GLOBAL',
      category: 'Strategy',
      product_type: 'game_key',
      publisher: 'Meridian Labs',
      release_year: 2025,
      image_url: null,
      art_theme: 'linear-gradient(155deg, #163052 0%, #3d1261 100%)',
      art_accent: '#63e3b4',
      summary: 'Deep space 4X colony builder blending orbital defense grids with asymmetric diplomatic events.',
      description: 'Chart uncharted star clusters, automate mineral freighters, and outlast galactic storms. Instant Epic Games Store activation code.',
      activation_steps: ['Launch Epic Games Launcher.', 'Select profile avatar → Redeem Code.', 'Paste the issued key and confirm.'],
      system_requirements: 'OS: Windows 10 64-bit · CPU: i5-9600K · RAM: 16 GB · GPU: GTX 1660 · Storage: 30 GB',
      msrp_cents: 4499,
      cashback_pct: 9,
      is_best_seller: 0,
      is_deal: 1,
      is_gift_card: 0,
      sold_count: 4290,
      rating_avg: 4.6,
      rating_count: 615,
      offers: [
        { seller: 'HyperCode Store', rating: 99.2, orders: 31800, price_cents: 2149, stock: 20 },
      ],
    },
    {
      slug: 'steam-wallet-50-eur',
      title: 'Steam Gift Card 50 EUR',
      platform: 'Steam',
      region: 'EUROPE',
      category: 'Gift Cards',
      product_type: 'gift_card',
      publisher: 'Valve Corporation',
      release_year: 2026,
      image_url: null,
      art_theme: 'linear-gradient(145deg, #1b2838 0%, #2a475e 100%)',
      art_accent: '#fad318',
      summary: 'Instant 50 EUR balance top-up for Steam games, DLC, software, and community market items.',
      description: 'Redeem directly into any EUR-denominated Steam account wallet. Funds never expire and unlock immediately after order confirmation.',
      activation_steps: ['Sign in to Steam Wallet redemption page.', 'Enter the 20-character digital gift code.', 'Balance updates instantly in the Steam header.'],
      system_requirements: 'Requires an active Steam account set to the EUR currency region.',
      msrp_cents: 5000,
      cashback_pct: 5,
      is_best_seller: 1,
      is_deal: 0,
      is_gift_card: 1,
      sold_count: 23400,
      rating_avg: 4.9,
      rating_count: 8910,
      offers: [
        { seller: 'VaultCards EU', rating: 99.7, orders: 68200, price_cents: 4789, stock: 120 },
        { seller: 'AtlasDigital', rating: 99.1, orders: 27400, price_cents: 4849, stock: 85 },
      ],
    },
    {
      slug: 'psn-gift-card-50-usd',
      title: 'PlayStation Store Card 50 USD',
      platform: 'PlayStation',
      region: 'UNITED STATES',
      category: 'Gift Cards',
      product_type: 'gift_card',
      publisher: 'Sony Interactive',
      release_year: 2026,
      image_url: null,
      art_theme: 'linear-gradient(145deg, #003791 0%, #0f1b52 100%)',
      art_accent: '#63e3b4',
      summary: 'Add 50 USD credit to US PlayStation Network accounts for digital titles and PlayStation Plus.',
      description: 'Delivered immediately to the Order and Key page after checkout. Valid across PS5, PS4, and web PlayStation Store purchases.',
      activation_steps: ['Open PlayStation Store → Redeem Codes.', 'Enter the digital voucher key.', 'Confirm to credit 50 USD to wallet balance.'],
      system_requirements: 'Valid for United States PlayStation Network accounts only.',
      msrp_cents: 5000,
      cashback_pct: 4,
      is_best_seller: 1,
      is_deal: 0,
      is_gift_card: 1,
      sold_count: 19100,
      rating_avg: 4.9,
      rating_count: 6200,
      offers: [
        { seller: 'ConsolePort', rating: 98.5, orders: 15400, price_cents: 4695, stock: 74 },
        { seller: 'VaultCards EU', rating: 99.7, orders: 68200, price_cents: 4750, stock: 55 },
      ],
    },
    {
      slug: 'xbox-game-pass-3m',
      title: 'Xbox Game Pass Ultimate 3 Months',
      platform: 'Xbox',
      region: 'GLOBAL',
      category: 'Gift Cards',
      product_type: 'gift_card',
      publisher: 'Microsoft',
      release_year: 2026,
      image_url: null,
      art_theme: 'linear-gradient(145deg, #105e26 0%, #112b38 100%)',
      art_accent: '#fad318',
      summary: 'Three months of console, PC, and cloud gaming plus day-one releases and online multiplayer.',
      description: 'Stackable subscription voucher usable on both Xbox Series X|S consoles and Windows PCs through the Microsoft account portal.',
      activation_steps: ['Visit redeem.microsoft.com while signed in.', 'Input the subscription key.', 'Confirm activation for 90 days of Game Pass Ultimate.'],
      system_requirements: 'Compatible with Xbox Series X|S, Xbox One, Windows 10/11 PC, and supported cloud browsers.',
      msrp_cents: 5099,
      cashback_pct: 11,
      is_best_seller: 1,
      is_deal: 1,
      is_gift_card: 1,
      sold_count: 16500,
      rating_avg: 4.9,
      rating_count: 4820,
      offers: [
        { seller: 'GameBridge Direct', rating: 98.9, orders: 24500, price_cents: 3499, stock: 63 },
        { seller: 'NordicKeyVault', rating: 99.4, orders: 42190, price_cents: 3620, stock: 40 },
      ],
    },
    {
      slug: 'nintendo-eshop-25',
      title: 'Nintendo eShop Card 25 EUR',
      platform: 'Nintendo',
      region: 'EUROPE',
      category: 'Gift Cards',
      product_type: 'gift_card',
      publisher: 'Nintendo',
      release_year: 2026,
      image_url: null,
      art_theme: 'linear-gradient(145deg, #8c1823 0%, #2b0e4f 100%)',
      art_accent: '#fad318',
      summary: 'Instant 25 EUR digital balance for Nintendo Switch eShop titles, indie gems, and DLC packs.',
      description: 'Apply directly on Nintendo Switch console or via the Nintendo web store. No payment card required on the console.',
      activation_steps: ['Open Nintendo eShop from the Switch home menu.', 'Choose Enter Code in the left sidebar.', 'Submit the key shown on the order receipt.'],
      system_requirements: 'European Nintendo Account (EUR currency).',
      msrp_cents: 2500,
      cashback_pct: 5,
      is_best_seller: 0,
      is_deal: 0,
      is_gift_card: 1,
      sold_count: 8930,
      rating_avg: 4.8,
      rating_count: 2340,
      offers: [
        { seller: 'VaultCards EU', rating: 99.7, orders: 68200, price_cents: 2349, stock: 90 },
      ],
    },
  ];

  const insertProduct = db.prepare(`
    INSERT INTO products (
      slug, title, platform, region, category, product_type, publisher, release_year,
      image_url, art_theme, art_accent, summary, description, activation_steps,
      system_requirements, msrp_cents, cashback_pct, is_best_seller, is_deal,
      is_gift_card, sold_count, rating_avg, rating_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertOffer = db.prepare(`
    INSERT INTO offers (product_id, seller_name, seller_rating, completed_orders, price_cents, stock_qty, is_instant)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);

  for (const p of products) {
    const res = insertProduct.run(
      p.slug,
      p.title,
      p.platform,
      p.region,
      p.category,
      p.product_type,
      p.publisher,
      p.release_year,
      p.image_url,
      p.art_theme,
      p.art_accent,
      p.summary,
      p.description,
      JSON.stringify(p.activation_steps),
      p.system_requirements,
      p.msrp_cents,
      p.cashback_pct,
      p.is_best_seller,
      p.is_deal,
      p.is_gift_card,
      p.sold_count,
      p.rating_avg,
      p.rating_count,
    );
    const productId = Number(res.lastInsertRowid);
    for (const o of p.offers) {
      insertOffer.run(productId, o.seller, o.rating, o.orders, o.price_cents, o.stock);
    }
  }
}
