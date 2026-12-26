import { ChevronRight } from 'lucide-react';

export type FlowStep = 'product' | 'cart' | 'checkout' | 'payment' | 'order';

const STEPS: Array<{ id: FlowStep; label: string }> = [
  { id: 'product', label: 'Product page' },
  { id: 'cart', label: 'Cart' },
  { id: 'checkout', label: 'Checkout' },
  { id: 'payment', label: 'Payment' },
  { id: 'order', label: 'Order and key' },
];

interface FlowProgressProps {
  current: FlowStep;
}

export function FlowProgress({ current }: FlowProgressProps) {
  const activeIdx = STEPS.findIndex((s) => s.id === current);
  return (
    <nav aria-label="Purchase progress" className="mb-6 overflow-x-auto border-b border-[#3d2180] pb-3">
      <ol className="flex min-w-max items-center gap-2 text-xs font-medium">
        {STEPS.map((step, idx) => {
          const isCurrent = step.id === current;
          const isDone = idx < activeIdx;
          return (
            <li key={step.id} className="flex items-center gap-2">
              <span
                className={`whitespace-nowrap transition-colors ${
                  isCurrent
                    ? 'font-bold text-[#fad318]'
                    : isDone
                      ? 'text-[#63e3b4]'
                      : 'text-[#9d90c7]'
                }`}
              >
                {idx + 1}. {step.label}
              </span>
              {idx < STEPS.length - 1 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#5b3fa3]" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
