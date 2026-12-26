import type {
  AuthUser,
  BannerItem,
  CartSummary,
  CategoryItem,
  HomepageBlockDescriptor,
  OrderRecord,
  ProductCardData,
  ProductDetailData,
  SearchResponse,
} from './types';

let memoryAuthToken: string | null = null;
const memoryGuestCartId = (() => {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return `guest_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
})();

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Cart-Id', memoryGuestCartId);
  if (memoryAuthToken) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }

  const response = await fetch(path, { ...init, headers });
  const text = await response.text();
  const contentType = (response.headers.get('content-type') || 'unknown').split(';')[0].trim() || 'unknown';
  let parsed: Record<string, unknown> = {};
  try {
    parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    throw new Error(`Server returned non-JSON response (${response.status}, ${contentType})`);
  }

  if (!response.ok) {
    const message = typeof parsed.error === 'string' ? parsed.error : `Request failed (${response.status})`;
    const err = new Error(message) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  return parsed as T;
}

export function formatMoney(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

// Homepage block services
export function fetchHomepageLayout() {
  return apiRequest<{ blocks: HomepageBlockDescriptor[]; source: string }>('/api/homepage/layout');
}

export function fetchBlockItems<T>(endpoint: string) {
  return apiRequest<{ items: T[]; service: string }>(endpoint);
}

export function fetchBannerBlock() {
  return fetchBlockItems<BannerItem>('/api/blocks/banner');
}

export function fetchCategoriesBlock() {
  return fetchBlockItems<CategoryItem>('/api/blocks/categories');
}

export function fetchProductBlock(endpoint: string) {
  return fetchBlockItems<ProductCardData>(endpoint);
}

// Catalog & search
export function fetchProductBySlug(slug: string) {
  return apiRequest<{ product: ProductDetailData }>(`/api/products/${encodeURIComponent(slug)}`);
}

export function fetchSearch(params: URLSearchParams) {
  const qs = params.toString();
  return apiRequest<SearchResponse>(`/api/search${qs ? `?${qs}` : ''}`);
}

// Auth
export function registerAccount(payload: { email: string; displayName: string; password: string }) {
  return apiRequest<{ user: AuthUser; token: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAccount(payload: { email: string; password: string }) {
  return apiRequest<{ user: AuthUser; token: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutAccount() {
  return apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export function fetchMe() {
  return apiRequest<{ user: AuthUser }>('/api/auth/me');
}

// Cart
export function fetchCart() {
  return apiRequest<{ cart: CartSummary }>('/api/cart');
}

export function addItemToCart(offerId: number, quantity = 1) {
  return apiRequest<{ cart: CartSummary }>('/api/cart/items', {
    method: 'POST',
    body: JSON.stringify({ offerId, quantity }),
  });
}

export function updateCartQuantity(itemId: number, quantity: number) {
  return apiRequest<{ cart: CartSummary }>(`/api/cart/items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });
}

export function removeCartEntry(itemId: number) {
  return apiRequest<{ cart: CartSummary }>(`/api/cart/items/${itemId}`, {
    method: 'DELETE',
  });
}

// Checkout, payment & orders
export function validateCheckoutSession() {
  return apiRequest<{ summary: CartSummary; buyerEmail: string }>('/api/checkout/validate', {
    method: 'POST',
  });
}

export function submitPayment(payload: { paymentMethod: 'card' | 'wallet' | 'paypal'; cardLast4?: string }) {
  return apiRequest<{ order: OrderRecord }>('/api/payments/process', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchOrders() {
  return apiRequest<{ orders: OrderRecord[] }>('/api/orders');
}

export function fetchOrderDetail(orderNumber: string) {
  return apiRequest<{ order: OrderRecord }>(`/api/orders/${encodeURIComponent(orderNumber)}`);
}
