import { useState, type FormEvent } from 'react';
import { CreditCard, ShieldCheck, Wallet } from 'lucide-react';
import { formatMoney, submitPayment } from '../api';
import type { AuthUser, CartSummary, OrderRecord } from '../types';
import { AuthGate } from './AuthGate';
import { FlowProgress } from './FlowProgress';

interface PaymentViewProps {
  user: AuthUser | null;
  cart: CartSummary;
  onAuthenticated: (user: AuthUser) => void;
  onBackToCheckout: () => void;
  onPaymentComplete: (order: OrderRecord) => void;
}

export function PaymentView({
  user,
  cart,
  onAuthenticated,
  onBackToCheckout,
  onPaymentComplete,
}: PaymentViewProps) {
  const [method, setMethod] = useState<'card' | 'wallet' | 'paypal'>('card');
  const [cardHolder, setCardHolder] = useState(user?.displayName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="space-y-6">
        <FlowProgress current="payment" />
        <div className="mx-auto max-w-lg">
          <AuthGate
            heading="Sign in required for payment"
            subtitle="Authenticate before authorizing payment and receiving digital activation keys."
            onAuthenticated={onAuthenticated}
          />
        </div>
      </div>
    );
  }

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const digits = cardNumber.replace(/\D/g, '');
      if (method === 'card' && digits.length < 4) {
        throw new Error('Enter at least 4 digits of a test card number.');
      }
      const res = await submitPayment({
        paymentMethod: method,
        cardLast4: method === 'card' ? digits.slice(-4) : undefined,
      });
      onPaymentComplete(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment could not be processed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <FlowProgress current="payment" />

      <div>
        <h1 className="font-display text-3xl font-extrabold text-white">Payment</h1>
        <p className="mt-1 text-sm text-[#c2b8e0]">
          Select a payment method to complete order authorization and generate digital keys immediately.
        </p>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <form onSubmit={(e) => void handlePay(e)} className="space-y-6 rounded-xl border border-[#4f2ca8] bg-[#1f0a4d] p-6 sm:p-8">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Payment method</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { id: 'card' as const, label: 'Card', icon: CreditCard },
                { id: 'wallet' as const, label: 'Eneba Wallet', icon: Wallet },
                { id: 'paypal' as const, label: 'PayPal', icon: ShieldCheck },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = method === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMethod(opt.id)}
                    className={`flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${
                      active
                        ? 'border-[#fad318] bg-[#2f146f] text-[#fad318]'
                        : 'border-[#3d2180] bg-[#140732] text-[#e0d9f5] hover:border-[#6e52b5]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {method === 'card' ? (
            <div className="space-y-4 border-t border-[#341a72] pt-5">
              <p className="text-xs text-[#63e3b4]">
                Sandbox checkout: raw card digits are never stored; only the last 4 digits are recorded as the payment reference.
              </p>
              <div>
                <label htmlFor="pay-name" className="mb-1.5 block text-xs font-semibold text-[#c2b8e0]">
                  Cardholder name
                </label>
                <input
                  id="pay-name"
                  type="text"
                  required
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder="Alex Mercer"
                  className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3.5 py-2.5 text-sm text-white placeholder-[#7a6aa8] focus:border-[#fad318] focus:outline-none"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                <div>
                  <label htmlFor="pay-number" className="mb-1.5 block text-xs font-semibold text-[#c2b8e0]">
                    Test card number
                  </label>
                  <input
                    id="pay-number"
                    type="text"
                    required
                    inputMode="numeric"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4242 4242 4242 4242"
                    className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#7a6aa8] focus:border-[#fad318] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pay-expiry" className="mb-1.5 block text-xs font-semibold text-[#c2b8e0]">
                    Expiry
                  </label>
                  <input
                    id="pay-expiry"
                    type="text"
                    required
                    maxLength={5}
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    placeholder="12/28"
                    className="w-full rounded-md border border-[#4f2ca8] bg-[#140732] px-3.5 py-2.5 font-mono text-sm text-white placeholder-[#7a6aa8] focus:border-[#fad318] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-[#3d2180] bg-[#140732] p-4 text-sm text-[#c2b8e0]">
              {method === 'wallet'
                ? 'Wallet balance will be verified against your signed-in account in this sandbox checkout.'
                : 'Express authorization will complete using your verified account email.'}
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-md border border-red-400/50 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToCheckout}
              className="text-sm font-semibold text-[#c2b8e0] hover:text-white"
            >
              Back to checkout
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-[#fad318] px-7 py-3 text-sm font-extrabold text-[#140732] transition-colors hover:bg-[#ffe047] disabled:opacity-60"
            >
              {submitting ? 'Processing payment...' : `Pay ${formatMoney(cart.totalCents)} & reveal key`}
            </button>
          </div>
        </form>

        <aside className="space-y-4 rounded-xl border border-[#3d2180] bg-[#1f0a4d] p-6">
          <h2 className="font-display text-lg font-bold text-white">Final total</h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between text-[#c2b8e0]">
              <dt>Subtotal</dt>
              <dd className="font-mono text-white tabular-nums">{formatMoney(cart.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between text-[#c2b8e0]">
              <dt>Service fee</dt>
              <dd className="font-mono text-white tabular-nums">{formatMoney(cart.serviceFeeCents)}</dd>
            </div>
            <div className="flex justify-between border-t border-[#3d2180] pt-3 text-base font-bold text-white">
              <dt>Amount due</dt>
              <dd className="font-mono text-xl tabular-nums">{formatMoney(cart.totalCents)}</dd>
            </div>
          </dl>
          <p className="text-xs text-[#c2b8e0]">
            Keys are issued atomically inside a database transaction upon successful confirmation.
          </p>
        </aside>
      </div>
    </div>
  );
}
