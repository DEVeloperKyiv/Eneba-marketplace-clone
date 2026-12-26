import { useState } from 'react';
import { CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { formatMoney, validateCheckoutSession } from '../api';
import type { AuthUser, CartSummary } from '../types';
import { AuthGate } from './AuthGate';
import { FlowProgress } from './FlowProgress';

interface CheckoutViewProps {
  user: AuthUser | null;
  cart: CartSummary;
  onAuthenticated: (user: AuthUser) => void;
  onBackToCart: () => void;
  onContinueToPayment: (validatedSummary: CartSummary) => void;
}

export function CheckoutView({
  user,
  cart,
  onAuthenticated,
  onBackToCart,
  onContinueToPayment,
}: CheckoutViewProps) {
  const [error, setError] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);

  const handleContinue = async () => {
    setValidating(true);
    setError(null);
    try {
      const res = await validateCheckoutSession();
      onContinueToPayment(res.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to validate checkout.');
    } finally {
      setValidating(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="space-y-6">
        <FlowProgress current="checkout" />
        <div className="rounded-xl border border-[#3d2180] bg-[#1f0a4d] p-12 text-center">
          <h1 className="font-display text-2xl font-bold text-white">No items in checkout</h1>
          <p className="mt-2 text-sm text-[#c2b8e0]">Return to the cart to review or add items before checking out.</p>
          <button
            type="button"
            onClick={onBackToCart}
            className="mt-5 rounded-md bg-[#fad318] px-5 py-2.5 text-sm font-bold text-[#140732]"
          >
            Open cart
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <FlowProgress current="checkout" />

      <div>
        <h1 className="font-display text-3xl font-extrabold text-white">Checkout</h1>
        <p className="mt-1 text-sm text-[#c2b8e0]">
          {user ? 'Confirm delivery details before proceeding to payment.' : 'Sign in required before continuing to payment.'}
        </p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          {!user ? (
            <AuthGate
              heading="Sign in required"
              subtitle="Create an account or sign in so purchased license keys attach securely to your order history. Items in the cart are preserved automatically."
              onAuthenticated={onAuthenticated}
            />
          ) : (
            <div className="space-y-6 rounded-xl border border-[#4f2ca8] bg-[#1f0a4d] p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4 border-b border-[#341a72] pb-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#63e3b4]" />
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">Account verified</h2>
                    <p className="mt-1 text-sm text-[#c2b8e0]">
                      Signed in as <span className="font-semibold text-white">{user.displayName}</span> ({user.email})
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-white">Digital key delivery</h3>
                <div className="flex items-start gap-3 rounded-lg border border-[#3d2180] bg-[#140732] p-4">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#fad318]" />
                  <div className="text-xs leading-relaxed text-[#c2b8e0]">
                    <p className="font-semibold text-white">Instant account vault + receipt</p>
                    <p className="mt-1">Keys unlock immediately on the Order and Key screen under {user.email}.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-[#341a72] pt-5">
                <h3 className="font-display text-sm font-bold text-white">Items confirmed for delivery</h3>
                <ul className="divide-y divide-[#341a72] text-sm">
                  {cart.items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div>
                        <p className="font-medium text-white">{item.productTitle}</p>
                        <p className="text-xs text-[#c2b8e0]">
                          {item.platform} · {item.region} · Qty {item.quantity} · {item.sellerName}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-white tabular-nums">
                        {formatMoney(item.lineTotalCents)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {error && (
                <p role="alert" className="rounded-md border border-red-400/50 bg-red-950/40 px-3 py-2 text-xs text-red-200">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={onBackToCart}
                  className="text-sm font-semibold text-[#c2b8e0] hover:text-white"
                >
                  Back to cart
                </button>
                <button
                  type="button"
                  disabled={validating}
                  onClick={() => void handleContinue()}
                  className="rounded-md bg-[#fad318] px-6 py-3 text-sm font-extrabold text-[#140732] transition-colors hover:bg-[#ffe047] disabled:opacity-60"
                >
                  {validating ? 'Validating cart...' : 'Continue to payment'}
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-4 rounded-xl border border-[#3d2180] bg-[#1f0a4d] p-6">
          <h2 className="font-display text-lg font-bold text-white">Order summary</h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between text-[#c2b8e0]">
              <dt>Items ({cart.itemCount})</dt>
              <dd className="font-mono text-white tabular-nums">{formatMoney(cart.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between text-[#c2b8e0]">
              <dt>Service fee</dt>
              <dd className="font-mono text-white tabular-nums">{formatMoney(cart.serviceFeeCents)}</dd>
            </div>
            <div className="flex justify-between text-[#63e3b4]">
              <dt>Cashback</dt>
              <dd className="font-mono tabular-nums">+{formatMoney(cart.cashbackCents)}</dd>
            </div>
            <div className="flex justify-between border-t border-[#3d2180] pt-3 text-base font-bold text-white">
              <dt>Total due</dt>
              <dd className="font-mono text-xl tabular-nums">{formatMoney(cart.totalCents)}</dd>
            </div>
          </dl>
          <p className="flex items-start gap-2 pt-2 text-xs text-[#c2b8e0]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#63e3b4]" />
            <span>Prices and stock are verified against the server before payment is authorized.</span>
          </p>
        </aside>
      </div>
    </div>
  );
}
