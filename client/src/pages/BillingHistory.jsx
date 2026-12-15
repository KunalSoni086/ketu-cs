// import { useCallback, useEffect, useState } from 'react';
// import { ChevronLeft, ChevronRight, Eye, Loader2, Printer, Search, X } from 'lucide-react';
// import ReceiptModal from '../components/ReceiptModal.jsx';
// import { useToast } from '../context/ToastContext.jsx';
// import { billApi, getErrorMessage } from '../services/api.js';
// import { formatCurrency, formatDate, formatTime } from '../utils/currency.js';

// const PAGE_SIZE = 10;

// export default function BillingHistory() {
//   const toast = useToast();
//   const [search, setSearch] = useState('');
//   const [debounced, setDebounced] = useState('');
//   const [date, setDate] = useState('');
//   const [page, setPage] = useState(1);
//   const [result, setResult] = useState({ bills: [], pages: 1, total: 0 });
//   const [summary, setSummary] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [opening, setOpening] = useState(null);
//   const [selected, setSelected] = useState(null); // { bill, autoPrint }
//   const [reloadKey, setReloadKey] = useState(0);

//   useEffect(() => {
//     const t = setTimeout(() => {
//       setDebounced(search.trim());
//       setPage(1);
//     }, 350);
//     return () => clearTimeout(t);
//   }, [search]);

//   useEffect(() => {
//     billApi.todaySummary().then((d) => setSummary(d.summary)).catch(() => setSummary(null));
//   }, []);

//   useEffect(() => {
//     let active = true;
//     setLoading(true);
//     setError('');
//     billApi
//       .list({ page, limit: PAGE_SIZE, search: debounced || undefined, date: date || undefined })
//       .then((d) => active && setResult(d))
//       .catch((err) => active && setError(getErrorMessage(err)))
//       .finally(() => active && setLoading(false));
//     return () => {
//       active = false;
//     };
//   }, [page, debounced, date, reloadKey]);

//   const openBill = useCallback(
//     async (bill, autoPrint) => {
//       setOpening(`${bill._id}:${autoPrint ? 'p' : 'v'}`);
//       try {
//         const d = await billApi.get(bill._id); // always show the saved record from MongoDB
//         setSelected({ bill: d.bill, autoPrint });
//       } catch (err) {
//         toast.error(getErrorMessage(err));
//       } finally {
//         setOpening(null);
//       }
//     },
//     [toast]
//   );

//   const filtered = Boolean(debounced || date);
//   const clearFilters = () => {
//     setSearch('');
//     setDebounced('');
//     setDate('');
//     setPage(1);
//   };

//   return (
//     <div className="space-y-5">
//       <div className="grid gap-4 sm:grid-cols-3">
//         <div className="card p-5">
//           <div className="text-sm text-ink/60">Today's sales</div>
//           <div className="font-display text-2xl font-bold text-velvet tabular-nums">{summary ? formatCurrency(summary.totalSales) : '—'}</div>
//         </div>
//         <div className="card p-5">
//           <div className="text-sm text-ink/60">Today's bills</div>
//           <div className="font-display text-2xl font-bold text-velvet tabular-nums">{summary ? summary.billCount : '—'}</div>
//         </div>
//         <div className="card p-5">
//           <div className="text-sm text-ink/60">{filtered ? 'Bills matching filters' : 'All bills'}</div>
//           <div className="font-display text-2xl font-bold text-velvet tabular-nums">{result.total}</div>
//         </div>
//       </div>

//       <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
//         <div className="relative flex-1">
//           <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
//           <input className="input pl-10" placeholder="Search by bill number, e.g. KC-000012" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search by bill number" />
//         </div>
//         <input type="date" className="input sm:w-48" value={date} onChange={(e) => { setDate(e.target.value); setPage(1); }} aria-label="Filter by date" />
//         {filtered && (
//           <button className="btn-ghost" onClick={clearFilters}><X size={16} /> Clear</button>
//         )}
//       </div>

//       <section className="card overflow-hidden">
//         {loading ? (
//           <div className="flex justify-center py-20 text-velvet"><Loader2 className="animate-spin" size={28} /></div>
//         ) : error ? (
//           <div className="p-8 text-center">
//             <p className="text-sm text-red-800">{error}</p>
//             <button className="btn-primary mt-4" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
//           </div>
//         ) : result.bills.length === 0 ? (
//           <p className="p-10 text-center text-sm text-ink/60">
//             {filtered ? 'No bills match these filters. Clear them to see every bill.' : 'No bills yet. Make your first bill on the Menu / Billing page.'}
//           </p>
//         ) : (
//           <div className="overflow-x-auto">
//             <table className="w-full min-w-[42rem] text-sm">
//               <thead>
//                 <tr className="border-b border-velvet/10 bg-cream text-left text-xs text-ink/60">
//                   <th className="px-5 py-3 font-medium">Bill No</th>
//                   <th className="px-3 py-3 font-medium">Date</th>
//                   <th className="px-3 py-3 font-medium">Time</th>
//                   <th className="px-3 py-3 text-center font-medium">Items</th>
//                   <th className="px-3 py-3 text-right font-medium">Total</th>
//                   <th className="px-5 py-3 text-right font-medium">Actions</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {result.bills.map((b) => (
//                   <tr key={b._id} className="border-b border-velvet/5 hover:bg-gold/10">
//                     <td className="px-5 py-3 font-semibold text-velvet">{b.billNumber}</td>
//                     <td className="px-3 py-3">{formatDate(b.createdAt)}</td>
//                     <td className="px-3 py-3">{formatTime(b.createdAt)}</td>
//                     <td className="px-3 py-3 text-center tabular-nums">{b.itemCount}</td>
//                     <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatCurrency(b.grandTotal)}</td>
//                     <td className="px-5 py-3">
//                       <div className="flex justify-end gap-2">
//                         <button className="btn-ghost !px-3 !py-1.5" onClick={() => openBill(b, false)} disabled={opening !== null}>
//                           {opening === `${b._id}:v` ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />} View Bill
//                         </button>
//                         <button className="btn-primary !px-3 !py-1.5" onClick={() => openBill(b, true)} disabled={opening !== null}>
//                           {opening === `${b._id}:p` ? <Loader2 size={14} className="animate-spin" /> : <Printer size={14} />} Print Receipt
//                         </button>
//                       </div>
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         )}

//         {!loading && !error && result.total > 0 && (
//           <div className="flex items-center justify-between border-t border-velvet/10 px-5 py-3 text-sm">
//             <span className="text-ink/60">Page {result.page || page} of {result.pages}</span>
//             <div className="flex gap-2">
//               <button className="btn-ghost !px-3 !py-1.5" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}><ChevronLeft size={16} /> Previous</button>
//               <button className="btn-ghost !px-3 !py-1.5" onClick={() => setPage((p) => p + 1)} disabled={page >= result.pages}>Next <ChevronRight size={16} /></button>
//             </div>
//           </div>
//         )}
//       </section>

//       {selected && <ReceiptModal bill={selected.bill} autoPrint={selected.autoPrint} onClose={() => setSelected(null)} />}
//     </div>
//   );
// }








































import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Loader2,
  Printer,
  Search,
  X,
  Banknote,
  Smartphone,
  ArrowLeftRight,
} from 'lucide-react';

import ReceiptModal from '../components/ReceiptModal.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { billApi, getErrorMessage } from '../services/api.js';
import { formatCurrency, formatDate, formatTime } from '../utils/currency.js';

const PAGE_SIZE = 10;

const paymentDetails = {
  cash: {
    label: 'Cash',
    icon: Banknote,
    className: 'bg-green-50 text-green-700',
  },
  upi: {
    label: 'UPI',
    icon: Smartphone,
    className: 'bg-blue-50 text-blue-700',
  },
  split: {
    label: 'Cash + UPI',
    icon: ArrowLeftRight,
    className: 'bg-purple-50 text-purple-700',
  },
};

export default function BillingHistory() {
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);

  const [result, setResult] = useState({
    bills: [],
    pages: 1,
    total: 0,
  });

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [opening, setOpening] = useState(null);
  const [selected, setSelected] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    billApi.todaySummary()
      .then((d) => setSummary(d.summary))
      .catch(() => setSummary(null));
  }, []);

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');

    billApi
      .list({
        page,
        limit: PAGE_SIZE,
        search: debounced || undefined,
        date: date || undefined,
      })
      .then((d) => active && setResult(d))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [page, debounced, date, reloadKey]);

  const openBill = useCallback(
    async (bill, autoPrint) => {
      setOpening(`${bill._id}:${autoPrint ? 'p' : 'v'}`);

      try {
        const d = await billApi.get(bill._id);

        // Always use the saved MongoDB record.
        setSelected({
          bill: d.bill,
          autoPrint,
        });
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setOpening(null);
      }
    },
    [toast]
  );

  const filtered = Boolean(debounced || date);

  const clearFilters = () => {
    setSearch('');
    setDebounced('');
    setDate('');
    setPage(1);
  };

  const PaymentBadge = ({ bill }) => {
    const method = paymentDetails[bill.paymentMethod] || paymentDetails.cash;
    const Icon = method.icon;

    return (
      <div className="flex min-w-[105px] flex-col items-start gap-1">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${method.className}`}
        >
          <Icon size={13} />
          {method.label}
        </span>

        {bill.paymentMethod === 'split' && (
          <span className="text-[11px] leading-relaxed text-ink/50">
            Cash: {formatCurrency(bill.cashAmount || 0)}
            <br />
            UPI: {formatCurrency(bill.upiAmount || 0)}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">

        <div className="card p-4 sm:p-5">
          <div className="text-sm text-ink/60">
            Today's sales
          </div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">
            {summary ? formatCurrency(summary.totalSales) : '—'}
          </div>
        </div>

        <div className="card p-4 sm:p-5">
          <div className="text-sm text-ink/60">
            Today's bills
          </div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">
            {summary ? summary.billCount : '—'}
          </div>
        </div>

        <div className="card p-4 sm:p-5">
          <div className="text-sm text-ink/60">
            {filtered ? 'Bills matching filters' : 'All bills'}
          </div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">
            {result.total}
          </div>
        </div>

      </div>

      {/* SEARCH AND FILTER */}
      <div className="card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">

        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40"
          />

          <input
            className="input w-full pl-10"
            placeholder="Search bill number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search by bill number"
          />
        </div>

        <input
          type="date"
          className="input w-full sm:w-48"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by date"
        />

        {filtered && (
          <button
            className="btn-ghost justify-center"
            onClick={clearFilters}
          >
            <X size={16} />
            Clear
          </button>
        )}

      </div>

      {/* BILL HISTORY */}
      <section className="card overflow-hidden">

        {loading ? (
          <div className="flex justify-center py-20 text-velvet">
            <Loader2 className="animate-spin" size={28} />
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-800">{error}</p>

            <button
              className="btn-primary mt-4"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Try again
            </button>
          </div>
        ) : result.bills.length === 0 ? (
          <p className="p-10 text-center text-sm text-ink/60">
            {filtered
              ? 'No bills match these filters. Clear them to see every bill.'
              : 'No bills yet. Make your first bill on the Menu / Billing page.'}
          </p>
        ) : (

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-sm">

              <thead>
                <tr className="border-b border-velvet/10 bg-cream text-left text-xs text-ink/60">
                  <th className="px-5 py-3 font-medium">Bill No</th>
                  <th className="px-3 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Time</th>
                  <th className="px-3 py-3 text-center font-medium">Items</th>
                  <th className="px-3 py-3 text-right font-medium">Total</th>
                  <th className="px-3 py-3 font-medium">Payment</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {result.bills.map((b) => (
                  <tr
                    key={b._id}
                    className="border-b border-velvet/5 transition hover:bg-gold/10"
                  >
                    <td className="whitespace-nowrap px-5 py-3 font-semibold text-velvet">
                      {b.billNumber}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      {formatDate(b.createdAt)}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      {formatTime(b.createdAt)}
                    </td>

                    <td className="px-3 py-3 text-center tabular-nums">
                      {b.itemCount}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(b.grandTotal)}
                    </td>

                    <td className="px-3 py-3">
                      <PaymentBadge bill={b} />
                    </td>

                    <td className="whitespace-nowrap px-5 py-3">
                      <div className="flex justify-end gap-2">

                        <button
                          className="btn-ghost !px-3 !py-1.5"
                          onClick={() => openBill(b, false)}
                          disabled={opening !== null}
                        >
                          {opening === `${b._id}:v` ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Eye size={14} />
                          )}
                          View
                        </button>

                        <button
                          className="btn-primary !px-3 !py-1.5"
                          onClick={() => openBill(b, true)}
                          disabled={opening !== null}
                        >
                          {opening === `${b._id}:p` ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Printer size={14} />
                          )}
                          Print
                        </button>

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && !error && result.total > 0 && (
          <div className="flex flex-col gap-3 border-t border-velvet/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">

            <span className="text-center text-sm text-ink/60 sm:text-left">
              Page {result.page || page} of {result.pages}
            </span>

            <div className="flex justify-center gap-2">

              <button
                className="btn-ghost !px-3 !py-1.5"
                onClick={() => setPage((p) => p - 1)}
                disabled={page <= 1}
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                className="btn-ghost !px-3 !py-1.5"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= result.pages}
              >
                Next
                <ChevronRight size={16} />
              </button>

            </div>
          </div>
        )}

      </section>

      {/* RECEIPT MODAL */}
      {selected && (
        <ReceiptModal
          bill={selected.bill}
          autoPrint={selected.autoPrint}
          onClose={() => setSelected(null)}
        />
      )}

    </div>
  );
}
