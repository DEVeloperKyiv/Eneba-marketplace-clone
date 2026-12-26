import { useCallback, useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Eye, EyeOff, KeyRound } from 'lucide-react';
import { fetchOrderDetail, fetchOrders, formatMoney } from '../api';
import type { AuthUser, OrderRecord } from '../types';
import { AuthGate } from './AuthGate';
import { FlowProgress } from './FlowProgress';

interface OrderKeyViewProps {
  user: AuthUser | null;
  orderNumber: string | null;
  initialOrder?: OrderRecord | null;
  onAuthenticated: (user: AuthUser) => void;
  onSelectOrder: (orderNumber: string) => void;
  onBackHome: () => void;
}

export function OrderKeyView({
  user,
  orderNumber,
  initialOrder = null,
  onAuthenticated,
  onSelectOrder,
  onBackHome,
}: OrderKeyViewProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [activeOrder, setActiveOrder] = useState<OrderRecord | null>(initialOrder);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const listRes = await fetchOrders();
      setOrders(listRes.orders);
      if (orderNumber) {
        const detail = await fetchOrderDetail(orderNumber);
        setActiveOrder(detail.order);
      } else if (initialOrder) {
        setActiveOrder(initialOrder);
      } else if (listRes.orders.length > 0) {
        setActiveOrder(listRes.orders[0]);
      } else {
        setActiveOrder(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [user, orderNumber, initialOrder]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleReveal = (keyId: string) => {
    setRevealedKeys((prev) => ({ ...prev, [keyId]: !prev[keyId] }));
  };

  const copyKey = async (keyValue: string) => {
    try {
      await navigator.clipboard.writeText(keyValue);
      setCopiedKey(keyValue);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg py-6">
        <AuthGate
          heading="Sign in to view orders and keys"
          subtitle="Digital license keys are private and accessible only to the purchasing account."
          onAuthenticated={onAuthenticated}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <FlowProgress current="order" />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-white">Order and key</h1>
          <p className="mt-1 text-sm text-[#c2b8e0]">
            Issued license codes stored in the account vault for {user.email}.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackHome}
          className="rounded-md border border-[#5b3fa3] px-4 py-2 text-xs font-bold text-white hover:border-[#fad318] hover:text-[#fad318]"
        >
          Back to store
        </button>
      </div>

      {loading && !activeOrder ? (
        <div className="h-64 animate-pulse rounded-xl border border-[#3d2180] bg-[#1f0a4d]" />
      ) : error ? (
        <div className="rounded-xl border border-[#3d2180] bg-[#1f0a4d] p-8 text-center">
          <p className="text-sm text-[#e0d9f5]">{error}</p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="mt-4 rounded-md bg-[#fad318] px-4 py-2 text-xs font-bold text-[#140732]"
          >
            Retry
          </button>
        </div>
      ) : !activeOrder ? (
        <div className="rounded-xl border border-[#3d2180] bg-[#1f0a4d] p-12 text-center">
          <KeyRound className="mx-auto h-10 w-10 text-[#6e52b5]" />
          <h2 className="mt-4 font-display text-xl font-bold text-white">No orders yet</h2>
          <p className="mt-2 text-sm text-[#c2b8e0]">Completed purchases and activation keys appear here immediately after payment.</p>
          <button
            type="button"
            onClick={onBackHome}
            className="mt-6 rounded-md bg-[#fad318] px-5 py-2.5 text-sm font-bold text-[#140732]"
          >
            Browse games
          </button>
        </div>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[260px_1fr]">
          <aside className="rounded-xl border border-[#3d2180] bg-[#1f0a4d] p-4">
            <h2 className="mb-3 px-2 font-display text-sm font-bold text-white">Order history</h2>
            <ul className="space-y-1.5">
              {orders.map((ord) => {
                const selected = ord.orderNumber === activeOrder.orderNumber;
                return (
                  <li key={ord.id}>
                    <button
                      type="button"
                      onClick={() => onSelectOrder(ord.orderNumber)}
                      className={`w-full rounded-md px-3 py-2.5 text-left transition-colors ${
                        selected ? 'bg-[#2f146f] text-[#fad318]' : 'text-[#e0d9f5] hover:bg-[#27105c]'
                      }`}
                    >
                      <p className="font-mono text-xs font-bold">{ord.orderNumber}</p>
                      <p className="mt-0.5 text-[11px] text-[#c2b8e0] tabular-nums">
                        {formatMoney(ord.totalCents)} · {ord.items.reduce((sum, i) => sum + i.quantity, 0)} keys
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <section className="space-y-6 rounded-xl border border-[#4f2ca8] bg-[#1f0a4d] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#341a72] pb-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#63e3b4]" />
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    Order {activeOrder.orderNumber}
                  </h2>
                  <p className="mt-1 text-xs text-[#c2b8e0]">
                    Status: <span className="font-semibold text-[#63e3b4]">{activeOrder.status}</span> · Paid via {activeOrder.paymentMethod} ({activeOrder.paymentReference})
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono text-2xl font-extrabold text-white tabular-nums">
                  {formatMoney(activeOrder.totalCents)}
                </p>
                <p className="text-xs text-[#63e3b4] tabular-nums">
                  +{formatMoney(activeOrder.cashbackCents)} cashback earned
                </p>
              </div>
            </div>

            <div className="space-y-5">
              {activeOrder.items.map((item) => (
                <div key={item.id} className="space-y-3 rounded-lg border border-[#3d2180] bg-[#140732] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">{item.productTitle}</h3>
                      <p className="text-xs text-[#c2b8e0]">
                        {item.platform} · {item.region} · Seller: {item.sellerName} · Qty {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-bold text-white tabular-nums">
                      {formatMoney(item.unitPriceCents * item.quantity)}
                    </span>
                  </div>

                  <div className="space-y-2 pt-1">
                    {item.licenseKeys.map((keyValue, idx) => {
                      const keyId = `${item.id}-${idx}`;
                      const visible = Boolean(revealedKeys[keyId]) || idx === 0 && orders[0]?.orderNumber === activeOrder.orderNumber;
                      const masked = keyValue.replace(/[A-Z0-9]/g, '•');
                      return (
                        <div
                          key={keyId}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#4f2ca8] bg-[#1f0a4d] px-4 py-3"
                        >
                          <div>
                            <p className="text-[11px] font-medium text-[#c2b8e0]">
                              Activation key #{idx + 1}
                            </p>
                            <p className="mt-0.5 font-mono text-sm font-bold tracking-wider text-[#fad318] sm:text-base">
                              {visible ? keyValue : masked}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleReveal(keyId)}
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#4f2ca8] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#fad318] hover:text-[#fad318]"
                            >
                              {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              <span>{visible ? 'Hide' : 'Reveal'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void copyKey(keyValue)}
                              className="inline-flex items-center gap-1.5 rounded-md bg-[#fad318] px-3 py-1.5 text-xs font-bold text-[#140732] hover:bg-[#ffe047]"
                            >
                              {copiedKey === keyValue ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              <span>{copiedKey === keyValue ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
