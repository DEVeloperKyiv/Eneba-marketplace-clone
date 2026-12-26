import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { formatMoney } from '../api';
import type { CartSummary } from '../types';
import { CoverArt } from './CoverArt';
import { FlowProgress } from './FlowProgress';

interface CartViewProps {
  cart: CartSummary;
  busy: boolean;
  onUpdateQty: (itemId: number, quantity: number) => void;
  onRemoveItem: (itemId: number) => void;
  onOpenProduct: (slug: string) => void;
  onContinueShopping: () => void;
  onProceedToCheckout: () => void;
}

export function CartView({
  cart,
  busy,
  onUpdateQty,
  onRemoveItem,
  onOpenProduct,
  onContinueShopping,
  onProceedToCheckout,
}: CartViewProps) {
  return (
    <div className="space-y-6">
      <FlowProgress current="cart" />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white">Shopping cart</h1>
          <p className="mt-1 text-sm text-[#c2b8e0] tabular-nums">
            {cart.itemCount} {cart.itemCount === 1 ? 'digital key' : 'digital keys'} ready for checkout
          </p>
        </div>
        <button
          type="button"
          onClick={onContinueShopping}
          className="text-sm font-semibold text-[#fad318] underline-offset-4 hover:underline"
        >
          Continue browsing
        </button>
      </div>

      {cart.items.length === 0 ? (
        <div className="rounded-xl border border-[#3d2180] bg-[#1f0a4d] p-14 text-center">
          <ShoppingCart className="mx-auto h-10 w-10 text-[#6e52b5]" />
          <h2 className="mt-4 font-display text-xl font-bold text-white">Cart is empty</h2>
          <p className="mt-2 text-sm text-[#c2b8e0]">Start from the homepage or search to add a digital game key or gift card.</p>
          <button
            type="button"
            onClick={onContinueShopping}
            className="mt-6 rounded-md bg-[#fad318] px-6 py-3 text-sm font-extrabold text-[#140732] hover:bg-[#ffe047]"
          >
            Browse marketplace
          </button>
        </div>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
          <div className="divide-y divide-[#341a72] overflow-hidden rounded-xl border border-[#3d2180] bg-[#1f0a4d]">
            {cart.items.map((item) => (
              <div key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => onOpenProduct(item.productSlug)}
                  className="h-24 w-20 shrink-0 overflow-hidden rounded-md border border-[#3d2180]"
                >
                  <CoverArt
                    title={item.productTitle}
                    platform={item.platform}
                    region={item.region}
                    imageUrl={item.imageUrl}
                    artTheme={item.artTheme}
                    artAccent={item.artAccent}
                    compact
                  />
                </button>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onOpenProduct(item.productSlug)}
                    className="text-left font-display text-base font-bold text-white hover:text-[#fad318]"
                  >
                    {item.productTitle}
                  </button>
                  <p className="mt-1 text-xs text-[#c2b8e0]">
                    {item.platform} · {item.region} · Seller: {item.sellerName}
                  </p>
                  <p className="mt-1 text-xs text-[#63e3b4] tabular-nums">
                    {item.cashbackPct}% cashback included
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center rounded-md border border-[#4f2ca8] bg-[#140732]">
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={`Decrease quantity for ${item.productTitle}`}
                      onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                      className="flex h-9 w-9 items-center justify-center text-white hover:text-[#fad318] disabled:opacity-50"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono text-sm font-bold text-white tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={busy || item.quantity >= item.stockQty}
                      aria-label={`Increase quantity for ${item.productTitle}`}
                      onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                      className="flex h-9 w-9 items-center justify-center text-white hover:text-[#fad318] disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="w-24 text-right">
                    <p className="font-mono text-base font-bold text-white tabular-nums">
                      {formatMoney(item.lineTotalCents)}
                    </p>
                    <p className="font-mono text-[11px] text-[#a99cd1] tabular-nums">
                      {formatMoney(item.unitPriceCents)} each
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`Remove ${item.productTitle}`}
                    onClick={() => onRemoveItem(item.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-md text-[#c2b8e0] hover:bg-[#321673] hover:text-white disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="space-y-4 rounded-xl border border-[#4f2ca8] bg-[#1f0a4d] p-6">
            <h2 className="font-display text-lg font-bold text-white">Order summary</h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between text-[#c2b8e0]">
                <dt>Subtotal</dt>
                <dd className="font-mono text-white tabular-nums">{formatMoney(cart.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between text-[#c2b8e0]">
                <dt>Service fee</dt>
                <dd className="font-mono text-white tabular-nums">{formatMoney(cart.serviceFeeCents)}</dd>
              </div>
              <div className="flex justify-between text-[#63e3b4]">
                <dt>Cashback reward</dt>
                <dd className="font-mono tabular-nums">+{formatMoney(cart.cashbackCents)}</dd>
              </div>
              <div className="flex justify-between border-t border-[#3d2180] pt-3 text-base font-bold text-white">
                <dt>Total</dt>
                <dd className="font-mono text-xl tabular-nums">{formatMoney(cart.totalCents)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full rounded-md bg-[#fad318] px-5 py-3 text-sm font-extrabold text-[#140732] transition-colors hover:bg-[#ffe047]"
            >
              Proceed to checkout
            </button>
            <p className="text-center text-xs text-[#c2b8e0]">
              Sign-in is required at checkout before payment and key issuance.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
