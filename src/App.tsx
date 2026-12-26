import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { LogOut, Search, ShoppingCart, User, X } from 'lucide-react';
import {
  addItemToCart,
  fetchCart,
  fetchMe,
  logoutAccount,
  removeCartEntry,
  setAuthToken,
  updateCartQuantity,
} from './api';
import type { AuthUser, CartSummary, OrderRecord } from './types';
import { HomepageView } from './components/HomepageView';
import { SearchView } from './components/SearchView';
import { ProductView } from './components/ProductView';
import { CartView } from './components/CartView';
import { CheckoutView } from './components/CheckoutView';
import { PaymentView } from './components/PaymentView';
import { OrderKeyView } from './components/OrderKeyView';
import { AuthGate } from './components/AuthGate';

type RouteState =
  | { view: 'home' }
  | { view: 'search'; query: string }
  | { view: 'product'; slug: string }
  | { view: 'cart' }
  | { view: 'checkout' }
  | { view: 'payment' }
  | { view: 'orders'; orderNumber: string | null };

const EMPTY_CART: CartSummary = {
  items: [],
  itemCount: 0,
  subtotalCents: 0,
  serviceFeeCents: 0,
  cashbackCents: 0,
  totalCents: 0,
};

function parseRouteFromLocation(): RouteState {
  const path = window.location.pathname;
  const search = window.location.search.replace(/^\?/, '');

  if (path === '/search') return { view: 'search', query: search };
  if (path.startsWith('/product/')) {
    const slug = path.replace('/product/', '').split('/')[0];
    if (slug) return { view: 'product', slug };
  }
  if (path === '/cart') return { view: 'cart' };
  if (path === '/checkout') return { view: 'checkout' };
  if (path === '/payment') return { view: 'payment' };
  if (path === '/orders') return { view: 'orders', orderNumber: null };
  if (path.startsWith('/orders/')) {
    const orderNumber = path.replace('/orders/', '').split('/')[0] || null;
    return { view: 'orders', orderNumber };
  }
  return { view: 'home' };
}

function routeToPath(route: RouteState): string {
  switch (route.view) {
    case 'home':
      return '/';
    case 'search':
      return route.query ? `/search?${route.query}` : '/search';
    case 'product':
      return `/product/${encodeURIComponent(route.slug)}`;
    case 'cart':
      return '/cart';
    case 'checkout':
      return '/checkout';
    case 'payment':
      return '/payment';
    case 'orders':
      return route.orderNumber ? `/orders/${encodeURIComponent(route.orderNumber)}` : '/orders';
  }
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseRouteFromLocation());
  const [searchInput, setSearchInput] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('q') || '';
  });
  const [user, setUser] = useState<AuthUser | null>(null);
  const [cart, setCart] = useState<CartSummary>(EMPTY_CART);
  const [cartBusy, setCartBusy] = useState(false);
  const [addingOfferId, setAddingOfferId] = useState<number | null>(null);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const navigate = useCallback((nextRoute: RouteState) => {
    setRoute(nextRoute);
    const nextPath = routeToPath(nextRoute);
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = parseRouteFromLocation();
      setRoute(next);
      if (next.view === 'search') {
        setSearchInput(new URLSearchParams(next.query).get('q') || '');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetchCart();
      setCart(res.cart);
    } catch {
      // Leave current cart intact on transient network failure
    }
  }, []);

  useEffect(() => {
    void refreshCart();
    void fetchMe()
      .then((res) => setUser(res.user))
      .catch(() => setUser(null));
  }, [refreshCart]);

  const handleNavigateTarget = (target: string) => {
    if (target.startsWith('/product/')) {
      navigate({ view: 'product', slug: target.replace('/product/', '') });
      return;
    }
    if (target.startsWith('/search')) {
      const q = target.split('?')[1] || '';
      navigate({ view: 'search', query: q });
      return;
    }
    navigate({ view: 'home' });
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchInput.trim()) params.set('q', searchInput.trim());
    navigate({ view: 'search', query: params.toString() });
  };

  const handleSelectCategory = (param: string, value: string) => {
    const params = new URLSearchParams();
    params.set(param, value);
    navigate({ view: 'search', query: params.toString() });
  };

  const handleAddToCart = async (offerId: number, goToCart: boolean) => {
    setAddingOfferId(offerId);
    try {
      const res = await addItemToCart(offerId, 1);
      setCart(res.cart);
      if (goToCart) {
        navigate({ view: 'cart' });
      } else {
        showToast('Added digital key to cart');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add item');
    } finally {
      setAddingOfferId(null);
    }
  };

  const handleUpdateQty = async (itemId: number, quantity: number) => {
    setCartBusy(true);
    try {
      const res = await updateCartQuantity(itemId, quantity);
      setCart(res.cart);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update quantity');
    } finally {
      setCartBusy(false);
    }
  };

  const handleRemoveItem = async (itemId: number) => {
    setCartBusy(true);
    try {
      const res = await removeCartEntry(itemId);
      setCart(res.cart);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to remove item');
    } finally {
      setCartBusy(false);
    }
  };

  const handleAuthenticated = (nextUser: AuthUser) => {
    setUser(nextUser);
    setAuthModalOpen(false);
    void refreshCart();
    showToast(`Signed in as ${nextUser.displayName}`);
  };

  const handleLogout = async () => {
    try {
      await logoutAccount();
    } catch {
      // Clear local session regardless
    }
    setAuthToken(null);
    setUser(null);
    setLastOrder(null);
    void refreshCart();
    showToast('Signed out');
    if (route.view === 'orders' || route.view === 'payment') {
      navigate({ view: 'home' });
    }
  };

  const handlePaymentComplete = (order: OrderRecord) => {
    setLastOrder(order);
    setCart(EMPTY_CART);
    navigate({ view: 'orders', orderNumber: order.orderNumber });
    showToast(`Order ${order.orderNumber} confirmed`);
  };

  return (
    <div className="flex min-h-screen flex-col text-white">
      <header className="sticky top-0 z-40 border-b border-[#5b2ed1]/70 bg-[#4618ac]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
          <button
            type="button"
            onClick={() => navigate({ view: 'home' })}
            className="shrink-0 whitespace-nowrap font-display text-2xl font-extrabold tracking-tight text-white hover:text-[#fad318]"
          >
            eneba
          </button>

          <form
            onSubmit={handleSearchSubmit}
            className="relative flex min-w-0 flex-1 max-w-xl items-center"
            role="search"
          >
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#c2b8e0]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search games, top-ups and gift cards"
              aria-label="Search games, top-ups and gift cards"
              className="w-full rounded-md border border-[#6e42db] bg-[#2a0e70] py-2 pl-10 pr-4 text-sm text-white placeholder-[#b5a7df] focus:border-[#fad318] focus:bg-[#220a5c] focus:outline-none"
            />
          </form>

          <nav className="flex shrink-0 items-center gap-4 text-sm font-semibold">
            <button
              type="button"
              onClick={() => navigate({ view: 'search', query: 'deals=1&sort=discount_desc' })}
              className="hidden whitespace-nowrap text-white/90 underline-offset-4 hover:text-[#fad318] hover:underline md:inline"
            >
              Deals
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'orders', orderNumber: null })}
              className="hidden whitespace-nowrap text-white/90 underline-offset-4 hover:text-[#fad318] hover:underline md:inline"
            >
              Orders
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="hidden items-center gap-1.5 whitespace-nowrap text-white/90 hover:text-[#fad318] sm:inline-flex"
                title={`Sign out (${user.email})`}
              >
                <LogOut className="h-4 w-4" />
                <span className="max-w-[110px] truncate">{user.displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-white/90 hover:text-[#fad318]"
              >
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Sign in</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate({ view: 'cart' })}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#fad318] px-3.5 py-2 text-xs font-extrabold text-[#140732] transition-colors hover:bg-[#ffe047]"
            >
              <ShoppingCart className="h-4 w-4 shrink-0" />
              <span>Cart</span>
              <span className="font-mono tabular-nums">({cart.itemCount})</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-8 sm:px-6">
        {route.view === 'home' && (
          <HomepageView
            onNavigateTarget={handleNavigateTarget}
            onOpenProduct={(slug) => navigate({ view: 'product', slug })}
            onOpenSearchQuery={(query) => navigate({ view: 'search', query })}
            onSelectCategory={handleSelectCategory}
            onQuickAdd={(offerId) => void handleAddToCart(offerId, false)}
            addingOfferId={addingOfferId}
          />
        )}

        {route.view === 'search' && (
          <SearchView
            queryString={route.query}
            onUpdateQuery={(query) => navigate({ view: 'search', query })}
            onOpenProduct={(slug) => navigate({ view: 'product', slug })}
            onQuickAdd={(offerId) => void handleAddToCart(offerId, false)}
            addingOfferId={addingOfferId}
          />
        )}

        {route.view === 'product' && (
          <ProductView
            slug={route.slug}
            onBack={() => navigate({ view: 'home' })}
            onOpenProduct={(slug) => navigate({ view: 'product', slug })}
            onAddToCart={(offerId, goToCart) => void handleAddToCart(offerId, goToCart)}
            addingOfferId={addingOfferId}
          />
        )}

        {route.view === 'cart' && (
          <CartView
            cart={cart}
            busy={cartBusy}
            onUpdateQty={(itemId, qty) => void handleUpdateQty(itemId, qty)}
            onRemoveItem={(itemId) => void handleRemoveItem(itemId)}
            onOpenProduct={(slug) => navigate({ view: 'product', slug })}
            onContinueShopping={() => navigate({ view: 'search', query: '' })}
            onProceedToCheckout={() => navigate({ view: 'checkout' })}
          />
        )}

        {route.view === 'checkout' && (
          <CheckoutView
            user={user}
            cart={cart}
            onAuthenticated={handleAuthenticated}
            onBackToCart={() => navigate({ view: 'cart' })}
            onContinueToPayment={(validated) => {
              setCart(validated);
              navigate({ view: 'payment' });
            }}
          />
        )}

        {route.view === 'payment' && (
          <PaymentView
            user={user}
            cart={cart}
            onAuthenticated={handleAuthenticated}
            onBackToCheckout={() => navigate({ view: 'checkout' })}
            onPaymentComplete={handlePaymentComplete}
          />
        )}

        {route.view === 'orders' && (
          <OrderKeyView
            user={user}
            orderNumber={route.orderNumber}
            initialOrder={lastOrder}
            onAuthenticated={handleAuthenticated}
            onSelectOrder={(orderNumber) => navigate({ view: 'orders', orderNumber })}
            onBackHome={() => navigate({ view: 'home' })}
          />
        )}
      </main>

      <footer className="mt-14 border-t border-[#3d2180] bg-[#140732]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-[#c2b8e0] sm:px-6">
          <div className="flex items-center gap-4">
            <span className="font-display text-base font-extrabold text-white">eneba</span>
            <span>Digital keys marketplace · Instant delivery</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => navigate({ view: 'home' })} className="hover:text-[#fad318]">
              Homepage
            </button>
            <button type="button" onClick={() => navigate({ view: 'search', query: '' })} className="hover:text-[#fad318]">
              Search catalog
            </button>
            <button type="button" onClick={() => navigate({ view: 'cart' })} className="hover:text-[#fad318]">
              Cart
            </button>
            <button type="button" onClick={() => navigate({ view: 'orders', orderNumber: null })} className="hover:text-[#fad318]">
              Order history
            </button>
          </div>
        </div>
      </footer>

      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md">
            <button
              type="button"
              aria-label="Close sign-in dialog"
              onClick={() => setAuthModalOpen(false)}
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-md text-[#c2b8e0] hover:bg-[#321673] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <AuthGate onAuthenticated={handleAuthenticated} />
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-md border border-[#fad318]/60 bg-[#1f0a4d] px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
