import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { formatCurrency } from '../utils/currency.js';

export default function Cart({ onMakeBill, onClose }) {
  const { items, add, decrement, remove, clear, totalItems, subtotal, maxQty } = useCart();

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-velvet/10 px-5 py-4">
        <div className="flex items-center gap-2">
          <ShoppingBag size={20} className="text-velvet" />
          <h2 className="font-display text-lg font-semibold text-velvet">Current bill</h2>
          <span className="rounded-full bg-gold/25 px-2.5 py-0.5 text-xs font-semibold text-velvet-deep">
            {totalItems} {totalItems === 1 ? 'item' : 'items'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {items.length > 0 && (
            <button onClick={clear} className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-velvet hover:bg-velvet/5">
              <Trash2 size={14} /> Clear Cart
            </button>
          )}
          {onClose && (
            <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-velvet/5 lg:hidden" aria-label="Close cart">
              <X size={20} />
            </button>
          )}
        </div>
      </div>

      <div className="min-h-[8rem] flex-1 overflow-y-auto px-5 py-3">
        {items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-10 text-center text-sm text-ink/60">
            <ShoppingBag size={36} className="mb-3 text-velvet/30" />
            Your bill is empty.
            <br />
            Tap Add on a menu item to start.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-velvet/10 text-left text-xs text-ink/60">
                <th className="pb-2 font-medium">Item</th>
                <th className="pb-2 text-right font-medium">Price</th>
                <th className="pb-2 text-center font-medium">Qty</th>
                <th className="pb-2 text-right font-medium">Total</th>
                <th className="w-6" />
              </tr>
            </thead>
            <tbody>
              {items.map((l) => (
                <tr key={l._id} className="border-b border-velvet/5 align-middle">
                  <td className="max-w-[8rem] py-3 pr-2 font-medium leading-snug">{l.name}</td>
                  <td className="py-3 text-right tabular-nums text-ink/70">{formatCurrency(l.price)}</td>
                  <td className="py-3">
                    <div className="flex items-center justify-center gap-1">
                      <button className="stepper-btn !h-6 !w-6" onClick={() => decrement(l._id)} aria-label={`Decrease ${l.name}`}>
                        <Minus size={12} />
                      </button>
                      <span className="w-6 text-center font-semibold tabular-nums">{l.quantity}</span>
                      <button className="stepper-btn !h-6 !w-6" onClick={() => add(l)} disabled={l.quantity >= maxQty} aria-label={`Increase ${l.name}`}>
                        <Plus size={12} />
                      </button>
                    </div>
                  </td>
                  <td className="py-3 text-right font-semibold tabular-nums">{formatCurrency(l.price * l.quantity)}</td>
                  <td className="py-3 pl-1 text-right">
                    <button onClick={() => remove(l._id)} className="rounded p-1 text-ink/40 hover:text-red-600" aria-label={`Remove ${l.name}`}>
                      <X size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="border-t border-velvet/10 px-5 pb-5 pt-4">
        <div className="flex justify-between text-sm text-ink/70">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatCurrency(subtotal)}</span>
        </div>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="font-semibold">Grand Total</span>
          <span className="font-display text-2xl font-bold text-velvet tabular-nums">{formatCurrency(subtotal)}</span>
        </div>
        <button onClick={onMakeBill} className="btn-gold mt-4 w-full py-3.5 text-base tracking-wide">
          MAKE BILL
        </button>
      </div>
    </div>
  );
}
