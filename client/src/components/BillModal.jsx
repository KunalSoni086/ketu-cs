// import { useEffect, useRef, useState } from 'react';
// import { Loader2, X } from 'lucide-react';
// import { useCart } from '../context/CartContext.jsx';
// import { billApi, getErrorMessage } from '../services/api.js';
// import { formatCurrency } from '../utils/currency.js';

// const makeRequestId = () =>
//   globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

// export default function BillModal({ onClose, onSuccess }) {
//   const { items, subtotal, totalItems } = useCart();
//   const [submitting, setSubmitting] = useState(false);
//   const [error, setError] = useState('');
//   // One key per confirmation dialog: retries and double clicks can never create two bills.
//   const requestId = useRef(makeRequestId());
//   const lock = useRef(false);

//   useEffect(() => {
//     const onKey = (e) => e.key === 'Escape' && !lock.current && onClose();
//     window.addEventListener('keydown', onKey);
//     return () => window.removeEventListener('keydown', onKey);
//   }, [onClose]);

//   const confirm = async () => {
//     if (lock.current) return;
//     lock.current = true;
//     setSubmitting(true);
//     setError('');
//     try {
//       const { bill } = await billApi.create({
//         requestId: requestId.current,
//         items: items.map((l) => ({ itemId: l._id, quantity: l.quantity })),
//       });
//       onSuccess(bill);
//     } catch (err) {
//       setError(getErrorMessage(err));
//       lock.current = false;
//       setSubmitting(false);
//     }
//   };

//   return (
//     <div className="fixed inset-0 z-[60] flex items-end justify-center bg-velvet-deep/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Confirm bill">
//       <div className="flex max-h-[92vh] w-full max-w-lg animate-slideUp flex-col rounded-t-3xl bg-cream-light shadow-lift sm:rounded-3xl">
//         <div className="flex items-center justify-between border-b border-velvet/10 px-6 py-4">
//           <h2 className="font-display text-xl font-semibold text-velvet">Confirm bill</h2>
//           <button onClick={onClose} disabled={submitting} className="rounded-lg p-1.5 hover:bg-velvet/5 disabled:opacity-40" aria-label="Close">
//             <X size={20} />
//           </button>
//         </div>

//         <div className="flex-1 overflow-y-auto px-6 py-4">
//           <table className="w-full text-sm">
//             <thead>
//               <tr className="border-b border-velvet/10 text-left text-xs text-ink/60">
//                 <th className="pb-2 font-medium">Item</th>
//                 <th className="pb-2 text-center font-medium">Qty</th>
//                 <th className="pb-2 text-right font-medium">Price</th>
//                 <th className="pb-2 text-right font-medium">Total</th>
//               </tr>
//             </thead>
//             <tbody>
//               {items.map((l) => (
//                 <tr key={l._id} className="border-b border-velvet/5">
//                   <td className="py-2.5 pr-2 font-medium">{l.name}</td>
//                   <td className="py-2.5 text-center tabular-nums">{l.quantity}</td>
//                   <td className="py-2.5 text-right tabular-nums text-ink/70">{formatCurrency(l.price)}</td>
//                   <td className="py-2.5 text-right font-semibold tabular-nums">{formatCurrency(l.price * l.quantity)}</td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>

//         <div className="border-t border-velvet/10 px-6 py-4">
//           <div className="flex justify-between text-sm text-ink/70">
//             <span>{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
//             <span className="tabular-nums">Subtotal {formatCurrency(subtotal)}</span>
//           </div>
//           <div className="mt-1 flex items-baseline justify-between">
//             <span className="font-semibold">Final payable amount</span>
//             <span className="font-display text-3xl font-bold text-velvet tabular-nums">{formatCurrency(subtotal)}</span>
//           </div>
//           {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">{error}</p>}
//           <div className="mt-4 grid grid-cols-2 gap-3">
//             <button className="btn-ghost" onClick={onClose} disabled={submitting}>Go back</button>
//             <button className="btn-gold" onClick={confirm} disabled={submitting}>
//               {submitting ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : error ? 'Try again' : 'Confirm & save bill'}
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }





















































import { useEffect, useRef, useState } from 'react';
import { Loader2, X, Banknote, Smartphone, ArrowLeftRight } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { billApi, getErrorMessage } from '../services/api.js';
import { formatCurrency } from '../utils/currency.js';

const makeRequestId = () =>
  globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export default function BillModal({ onClose, onSuccess }) {
  const { items, subtotal, totalItems } = useCart();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [cashAmount, setCashAmount] = useState('');
  const [upiAmount, setUpiAmount] = useState('');

  const requestId = useRef(makeRequestId());
  const lock = useRef(false);

  const cash = cashAmount.trim() === '' ? NaN : Number(cashAmount);
  const upi = upiAmount.trim() === '' ? NaN : Number(upiAmount);

  const isSplitPaymentValid =
    paymentMethod !== 'split' ||
    (
      Number.isFinite(cash) &&
      Number.isFinite(upi) &&
      cash >= 0 &&
      upi >= 0 &&
      Math.round((cash + upi) * 100) === Math.round(subtotal * 100)
    );

  const confirm = async () => {
    if (lock.current) return;

    if (!isSplitPaymentValid) {
      setError(`Cash and UPI amounts must equal ${formatCurrency(subtotal)}`);
      return;
    }

    lock.current = true;
    setSubmitting(true);
    setError('');

    try {
      const { bill } = await billApi.create({
        requestId: requestId.current,
        items: items.map((l) => ({
          itemId: l._id,
          quantity: l.quantity,
        })),
        paymentMethod,
        cashAmount:
          paymentMethod === 'cash'
            ? subtotal
            : paymentMethod === 'split'
              ? cash
              : 0,
        upiAmount:
          paymentMethod === 'upi'
            ? subtotal
            : paymentMethod === 'split'
              ? upi
              : 0,
      });

      onSuccess(bill);
    } catch (err) {
      setError(getErrorMessage(err));
      lock.current = false;
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !lock.current) onClose();
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handlePaymentChange = (method) => {
    setPaymentMethod(method);
    setCashAmount('');
    setUpiAmount('');
    setError('');
  };

  const paymentOptions = [
    { id: 'cash', label: 'Cash', icon: Banknote },
    { id: 'upi', label: 'UPI', icon: Smartphone },
    { id: 'split', label: 'Cash + UPI', icon: ArrowLeftRight },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center overflow-hidden bg-velvet-deep/60 backdrop-blur-sm sm:items-center sm:p-3 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm bill"
    >
      <div className="flex h-[94dvh] max-h-[850px] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-cream-light shadow-lift sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl">

        {/* HEADER */}
        <div className="flex shrink-0 items-center justify-between border-b border-velvet/10 px-4 py-3 sm:px-6 sm:py-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-velvet sm:text-xl">
              Confirm bill
            </h2>
            <p className="text-xs text-ink/50">
              Review items and select payment
            </p>
          </div>

          <button
            onClick={onClose}
            disabled={submitting}
            className="rounded-full p-2 transition hover:bg-velvet/10 disabled:opacity-40"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* SCROLLABLE CONTENT */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">

          {/* ITEMS */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[340px] text-sm">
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
                    <td className="max-w-[130px] break-words py-3 pr-2 font-medium">
                      {l.name}
                    </td>

                    <td className="whitespace-nowrap py-3 text-center tabular-nums">
                      {l.quantity}
                    </td>

                    <td className="whitespace-nowrap py-3 text-right text-ink/70 tabular-nums">
                      {formatCurrency(l.price)}
                    </td>

                    <td className="whitespace-nowrap py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(l.price * l.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* BILL SUMMARY */}
          <div className="mt-4 rounded-xl border border-velvet/10 bg-white/60 p-3 sm:p-4">
            <div className="flex justify-between text-sm text-ink/60">
              <span>
                {totalItems} {totalItems === 1 ? 'item' : 'items'}
              </span>
              <span>Subtotal</span>
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-velvet">
                Final payable amount
              </span>

              <span className="font-display text-2xl font-bold text-velvet tabular-nums sm:text-3xl">
                {formatCurrency(subtotal)}
              </span>
            </div>
          </div>

          {/* PAYMENT METHODS */}
          <div className="mt-5">
            <h3 className="mb-3 text-sm font-semibold text-velvet sm:text-base">
              Select Payment Method
            </h3>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {paymentOptions.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handlePaymentChange(id)}
                  className={`flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl border px-1 py-3 text-xs font-semibold transition sm:min-h-[76px] sm:text-sm ${
                    paymentMethod === id
                      ? 'border-velvet bg-velvet text-white shadow-sm'
                      : 'border-velvet/15 bg-white text-velvet hover:border-velvet/40 hover:bg-velvet/5'
                  }`}
                >
                  <Icon size={20} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* SPLIT PAYMENT INPUTS */}
          {paymentMethod === 'split' && (
            <div className="mt-4 space-y-3 rounded-xl border border-velvet/10 bg-white/60 p-3 sm:p-4">

              <h3 className="text-sm font-semibold text-velvet">
                Enter Payment Details
              </h3>

              <div>
                <label
                  htmlFor="cashAmount"
                  className="mb-1.5 block text-sm font-medium text-velvet"
                >
                  Cash Amount (₹)
                </label>

                <input
                  id="cashAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={cashAmount}
                  onChange={(e) => {
                    setCashAmount(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter cash amount"
                  className="w-full min-w-0 rounded-lg border border-velvet/20 bg-white px-3 py-3 text-base outline-none transition focus:border-velvet focus:ring-2 focus:ring-velvet/10"
                />
              </div>

              <div>
                <label
                  htmlFor="upiAmount"
                  className="mb-1.5 block text-sm font-medium text-velvet"
                >
                  UPI Amount (₹)
                </label>

                <input
                  id="upiAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={upiAmount}
                  onChange={(e) => {
                    setUpiAmount(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter UPI amount"
                  className="w-full min-w-0 rounded-lg border border-velvet/20 bg-white px-3 py-3 text-base outline-none transition focus:border-velvet focus:ring-2 focus:ring-velvet/10"
                />
              </div>

              {/* PAYMENT BREAKDOWN */}
              <div className="rounded-lg bg-velvet/5 p-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-ink/60">Cash</span>
                  <span className="font-medium tabular-nums">
                    {Number.isFinite(cash) ? formatCurrency(cash) : '—'}
                  </span>
                </div>

                <div className="mt-2 flex justify-between gap-2">
                  <span className="text-ink/60">UPI</span>
                  <span className="font-medium tabular-nums">
                    {Number.isFinite(upi) ? formatCurrency(upi) : '—'}
                  </span>
                </div>

                <div className="mt-3 flex justify-between gap-2 border-t border-velvet/10 pt-3 font-bold">
                  <span>Total entered</span>
                  <span className="tabular-nums">
                    {Number.isFinite(cash) && Number.isFinite(upi)
                      ? formatCurrency(cash + upi)
                      : '—'}
                  </span>
                </div>

                <div className="mt-2 flex justify-between gap-2">
                  <span className="text-ink/60">Bill total</span>
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(subtotal)}
                  </span>
                </div>

                {!isSplitPaymentValid && (
                  <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs font-medium leading-relaxed text-red-700">
                    Cash + UPI amount must equal {formatCurrency(subtotal)}.
                    Please enter the correct amounts.
                  </p>
                )}

                {isSplitPaymentValid && (
                  <p className="mt-3 text-xs font-semibold text-green-700">
                    ✓ Payment amount matched!
                  </p>
                )}
              </div>
            </div>
          )}

          {/* API ERROR */}
          {error && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800 ring-1 ring-red-200">
              {error}
            </p>
          )}
        </div>

        {/* FIXED FOOTER */}
        <div className="shrink-0 border-t border-velvet/10 bg-cream-light px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 sm:py-4">
          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <button
              type="button"
              className="btn-ghost min-w-0 py-3 text-sm"
              onClick={onClose}
              disabled={submitting}
            >
              Go back
            </button>

            <button
              type="button"
              className="btn-gold flex min-w-0 items-center justify-center gap-2 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              onClick={confirm}
              disabled={submitting || !isSplitPaymentValid}
            >
              {submitting ? (
                <>
                  <Loader2 size={16} className="shrink-0 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Confirm & save</span>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
