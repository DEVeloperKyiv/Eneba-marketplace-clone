import path from 'node:path';
import fs from 'node:fs';
import express, { type Request, type Response } from 'express';
import { getDb } from './server/db.ts';
import {
  addCartItem,
  clearCart,
  getBannersBlock,
  getBestSellersBlock,
  getCartSummary,
  getCategoriesBlock,
  getDealsBlock,
  getGiftCardsBlock,
  getHomepageLayout,
  getOrderByNumber,
  getProductBySlug,
  getUserFromToken,
  getUserOrders,
  loginUser,
  logoutToken,
  processPaymentAndFulfillOrder,
  registerUser,
  removeCartItem,
  searchProducts,
  updateCartItemQty,
  validateCheckout,
} from './server/services.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const db = getDb();
const app = express();
app.use(express.json({ limit: '1mb' }));

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim();
}

function getCartOwner(req: Request): { ownerType: 'user' | 'guest'; ownerKey: string } {
  const user = getUserFromToken(db, extractBearerToken(req));
  if (user) {
    return { ownerType: 'user', ownerKey: String(user.id) };
  }
  const cartId = String(req.headers['x-cart-id'] || '').trim();
  const safeId = /^[A-Za-z0-9_-]{8,80}$/.test(cartId) ? cartId : 'default-guest';
  return { ownerType: 'guest', ownerKey: safeId };
}

function getGuestCartHeader(req: Request): string | undefined {
  const cartId = String(req.headers['x-cart-id'] || '').trim();
  return /^[A-Za-z0-9_-]{8,80}$/.test(cartId) ? cartId : undefined;
}

// Homepage layout & isolated block services (mirrors PHP service architecture)
app.get('/api/homepage/layout', (_req: Request, res: Response) => {
  res.json({ blocks: getHomepageLayout(db), source: 'homepage-layout-service' });
});

app.get('/api/blocks/banner', (_req: Request, res: Response) => {
  res.json({ items: getBannersBlock(db), service: 'banner-service' });
});

app.get('/api/blocks/best-sellers', (_req: Request, res: Response) => {
  res.json({ items: getBestSellersBlock(db), service: 'best-sellers-service' });
});

app.get('/api/blocks/deals', (_req: Request, res: Response) => {
  res.json({ items: getDealsBlock(db), service: 'deals-service' });
});

app.get('/api/blocks/categories', (_req: Request, res: Response) => {
  res.json({ items: getCategoriesBlock(db), service: 'categories-service' });
});

app.get('/api/blocks/gift-cards', (_req: Request, res: Response) => {
  res.json({ items: getGiftCardsBlock(db), service: 'gift-cards-service' });
});

// Product detail & search services
app.get('/api/products/:slug', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim().slice(0, 120);
  if (!/^[a-z0-9-]+$/.test(slug)) {
    res.status(400).json({ error: 'Invalid product identifier.' });
    return;
  }
  const product = getProductBySlug(db, slug);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product });
});

app.get('/api/search', (req: Request, res: Response) => {
  const minRaw = req.query.minPrice ? Number(req.query.minPrice) : undefined;
  const maxRaw = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
  const result = searchProducts(db, {
    q: typeof req.query.q === 'string' ? req.query.q.slice(0, 100) : undefined,
    platform: typeof req.query.platform === 'string' ? req.query.platform.slice(0, 40) : undefined,
    region: typeof req.query.region === 'string' ? req.query.region.slice(0, 40) : undefined,
    category: typeof req.query.category === 'string' ? req.query.category.slice(0, 40) : undefined,
    type: typeof req.query.type === 'string' ? req.query.type.slice(0, 40) : undefined,
    dealsOnly: req.query.deals === '1',
    minPriceCents: minRaw !== undefined && Number.isFinite(minRaw) && minRaw >= 0 ? Math.round(minRaw * 100) : undefined,
    maxPriceCents: maxRaw !== undefined && Number.isFinite(maxRaw) && maxRaw >= 0 ? Math.round(maxRaw * 100) : undefined,
    sort: typeof req.query.sort === 'string' ? req.query.sort.slice(0, 30) : 'best_selling',
  });
  res.json(result);
});

// Authentication routes
app.post('/api/auth/register', (req: Request, res: Response) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const data = registerUser(db, email, displayName, password, getGuestCartHeader(req));
    res.status(201).json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registration failed.';
    res.status(400).json({ error: message });
  }
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const data = loginUser(db, email, password, getGuestCartHeader(req));
    res.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sign-in failed.';
    res.status(401).json({ error: message });
  }
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  logoutToken(db, extractBearerToken(req));
  res.json({ ok: true });
});

app.get('/api/auth/me', (req: Request, res: Response) => {
  const user = getUserFromToken(db, extractBearerToken(req));
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  res.json({ user });
});

// Cart routes (supports guest cart before checkout sign-in gate)
app.get('/api/cart', (req: Request, res: Response) => {
  const { ownerType, ownerKey } = getCartOwner(req);
  res.json({ cart: getCartSummary(db, ownerType, ownerKey) });
});

app.post('/api/cart/items', (req: Request, res: Response) => {
  try {
    const offerId = Number(req.body?.offerId);
    const quantity = Number(req.body?.quantity ?? 1);
    if (!Number.isInteger(offerId) || offerId <= 0) {
      res.status(400).json({ error: 'Valid offerId is required.' });
      return;
    }
    const { ownerType, ownerKey } = getCartOwner(req);
    const cart = addCartItem(db, ownerType, ownerKey, offerId, quantity);
    res.status(201).json({ cart });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to add item.';
    res.status(400).json({ error: message });
  }
});

app.patch('/api/cart/items/:id', (req: Request, res: Response) => {
  try {
    const itemId = Number(req.params.id);
    const quantity = Number(req.body?.quantity);
    if (!Number.isInteger(itemId) || itemId <= 0 || !Number.isFinite(quantity)) {
      res.status(400).json({ error: 'Valid item id and quantity required.' });
      return;
    }
    const { ownerType, ownerKey } = getCartOwner(req);
    const cart = updateCartItemQty(db, ownerType, ownerKey, itemId, quantity);
    res.json({ cart });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to update cart item.';
    res.status(400).json({ error: message });
  }
});

app.delete('/api/cart/items/:id', (req: Request, res: Response) => {
  const itemId = Number(req.params.id);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    res.status(400).json({ error: 'Valid item id required.' });
    return;
  }
  const { ownerType, ownerKey } = getCartOwner(req);
  res.json({ cart: removeCartItem(db, ownerType, ownerKey, itemId) });
});

app.delete('/api/cart', (req: Request, res: Response) => {
  const { ownerType, ownerKey } = getCartOwner(req);
  res.json({ cart: clearCart(db, ownerType, ownerKey) });
});

// Checkout & payment routes (STRICT sign-in required)
app.post('/api/checkout/validate', (req: Request, res: Response) => {
  const user = getUserFromToken(db, extractBearerToken(req));
  if (!user) {
    res.status(401).json({ error: 'Sign in required before checkout.' });
    return;
  }
  try {
    const summary = validateCheckout(db, user.id);
    res.json({ summary, buyerEmail: user.email });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout validation failed.';
    res.status(400).json({ error: message });
  }
});

app.post('/api/payments/process', (req: Request, res: Response) => {
  const user = getUserFromToken(db, extractBearerToken(req));
  if (!user) {
    res.status(401).json({ error: 'Sign in required before payment.' });
    return;
  }
  try {
    const method = typeof req.body?.paymentMethod === 'string' ? req.body.paymentMethod : 'card';
    const last4 = typeof req.body?.cardLast4 === 'string' ? req.body.cardLast4.replace(/\D/g, '').slice(-4) : '';
    const order = processPaymentAndFulfillOrder(db, user, method, last4);
    res.status(201).json({ order });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payment processing failed.';
    res.status(400).json({ error: message });
  }
});

// Order history & digital keys (STRICT auth + owner check)
app.get('/api/orders', (req: Request, res: Response) => {
  const user = getUserFromToken(db, extractBearerToken(req));
  if (!user) {
    res.status(401).json({ error: 'Sign in required to view orders.' });
    return;
  }
  res.json({ orders: getUserOrders(db, user.id) });
});

app.get('/api/orders/:orderNumber', (req: Request, res: Response) => {
  const user = getUserFromToken(db, extractBearerToken(req));
  if (!user) {
    res.status(401).json({ error: 'Sign in required to view order keys.' });
    return;
  }
  const orderNumber = String(req.params.orderNumber || '').trim().slice(0, 40);
  if (!/^ENB-\d{4}-[A-F0-9]{6}$/.test(orderNumber)) {
    res.status(400).json({ error: 'Invalid order number.' });
    return;
  }
  const order = getOrderByNumber(db, user.id, orderNumber);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order });
});

async function startServer() {
  if (!isProduction) {
    // Serve a WebSocket-free /@vite/client shim in middleware mode so Vite CSS
    // and React dev modules work without attempting blocked HMR WebSocket connections.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheets = new Map();
export function updateStyle(id, content) {
  let style = sheets.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheets.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheets.get(id);
  if (style) {
    style.remove();
    sheets.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const sep = url.includes('?') ? '&' : '?';
  return url + sep + queryToInject;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Eneba Marketplace server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
