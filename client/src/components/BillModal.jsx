import { useEffect, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { billApi, getErrorMessage } from '../services/api.js';
import { formatCurrency } from '../utils/currency.js';

const makeRequestId = () =>
  globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export default function BillModal({ onClose, onSuccess }) {
  const { items, subtotal, totalItems } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  // One key per confirmation dialog: retries and double clicks can never create two bills.
  const requestId = useRef(makeRequestId());
  const lock = useRef(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !lock.current && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const confirm = async () => {
    if (lock.current) return;
    lock.current = true;
    setSubmitting(true);
    setError('');
    try {
      const { bill } = await billApi.create({
        requestId: requestId.current,
        items: items.map((l) => ({ itemId: l._id, quantity: l.quantity })),
      });
      onSuccess(bill);
    } catch (err) {
      setError(getErrorMessage(err));
      lock.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-velvet-deep/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Confirm bill">
      <div className="flex max-h-[92vh] w-full max-w-lg animate-slideUp flex-col rounded-t-3xl bg-cream-light shadow-lift sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-velvet/10 px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-velvet">Confirm bill</h2>
          <button onClick={onClose} disabled={submitting} className="rounded-lg p-1.5 hover:bg-velvet/5 disabled:opacity-40" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-velvet/10 text-left text-xs text-ink/60">
                <th className="pb-2 font-medium">Item</th>
                <th className="pb-2 text-center font-medium">Qty</th>
                <th className="pb-2 text-right font-medium">Price</th>
                <th className="pb-2 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((l) => (
                <tr key={l._id} className="border-b border-velvet/5">
                  <td className="py-2.5 pr-2 font-medium">{l.name}</td>
                  <td className="py-2.5 text-center tabular-nums">{l.quantity}</td>
                  <td className="py-2.5 text-right tabular-nums text-ink/70">{formatCurrency(l.price)}</td>
                  <td className="py-2.5 text-right font-semibold tabular-nums">{formatCurrency(l.price * l.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-velvet/10 px-6 py-4">
          <div className="flex justify-between text-sm text-ink/70">
            <span>{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
            <span className="tabular-nums">Subtotal {formatCurrency(subtotal)}</span>
          </div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="font-semibold">Final payable amount</span>
            <span className="font-display text-3xl font-bold text-velvet tabular-nums">{formatCurrency(subtotal)}</span>
          </div>
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">{error}</p>}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button className="btn-ghost" onClick={onClose} disabled={submitting}>Go back</button>
            <button className="btn-gold" onClick={confirm} disabled={submitting}>
              {submitting ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : error ? 'Try again' : 'Confirm & save bill'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
