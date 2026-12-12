import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Search, X } from 'lucide-react';
import PackageFormModal from '../components/PackageFormModal.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage, packageApi } from '../services/api.js';
import { formatCurrency, formatDate, todayInput, toInputDate } from '../utils/currency.js';

const PAGE_SIZE = 10;

const PAYMENT_STYLE = {
  Paid: 'bg-green-100 text-green-800',
  Partial: 'bg-gold/30 text-velvet-deep',
  Pending: 'bg-red-100 text-red-800',
};

function subscriptionState(entry) {
  const today = todayInput();
  const start = toInputDate(entry.startDate);
  const end = toInputDate(entry.endDate);
  if (today < start) return ['Upcoming', 'bg-velvet/10 text-velvet'];
  if (today > end) return ['Expired', 'bg-ink/10 text-ink/70'];
  return ['Active', 'bg-green-100 text-green-800'];
}

export default function PackageCustomers() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [timing, setTiming] = useState('');
  const [plan, setPlan] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ entries: [], pages: 1, total: 0, summary: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [modal, setModal] = useState(null); // null | { entry: object | null }

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    packageApi
      .list({ page, limit: PAGE_SIZE, search: debounced || undefined, timing: timing || undefined, plan: plan || undefined, paymentStatus: paymentStatus || undefined })
      .then((d) => active && setResult(d))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page, debounced, timing, plan, paymentStatus, reloadKey]);

  const handleSaved = (entry, wasEditing) => {
    setModal(null);
    toast.success(wasEditing ? `${entry.customerName}'s package updated.` : `Package for ${entry.customerName} added.`);
    if (!wasEditing) setPage(1);
    setReloadKey((k) => k + 1);
  };

  const filtered = Boolean(debounced || timing || plan || paymentStatus);
  const clearFilters = () => {
    setSearch('');
    setDebounced('');
    setTiming('');
    setPlan('');
    setPaymentStatus('');
    setPage(1);
  };
  const s = result.summary;
  const onFilter = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-velvet">Package customers</h2>
          <p className="text-sm text-ink/60">Weekly and monthly meal packages, with payments.</p>
        </div>
        <button className="btn-primary" onClick={() => setModal({ entry: null })}><Plus size={16} /> Add package customer</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="text-sm text-ink/60">Active packages</div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">{s ? s.activePackages : '—'}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-ink/60">Total collected</div>
          <div className="font-display text-2xl font-bold text-green-800 tabular-nums">{s ? formatCurrency(s.totalPaid) : '—'}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-ink/60">Total pending</div>
          <div className="font-display text-2xl font-bold text-red-700 tabular-nums">{s ? formatCurrency(s.totalPending) : '—'}</div>
        </div>
      </div>

      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
          <input className="input pl-10" placeholder="Search customer name" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search customers" />
        </div>
        <select className="input lg:w-36" value={timing} onChange={onFilter(setTiming)} aria-label="Filter by timing">
          <option value="">All timings</option>
          <option>Morning</option>
          <option>Evening</option>
        </select>
        <select className="input lg:w-36" value={plan} onChange={onFilter(setPlan)} aria-label="Filter by plan">
          <option value="">All plans</option>
          <option>Weekly</option>
          <option>Monthly</option>
        </select>
        <select className="input lg:w-40" value={paymentStatus} onChange={onFilter(setPaymentStatus)} aria-label="Filter by payment status">
          <option value="">All payments</option>
          <option>Paid</option>
          <option>Partial</option>
          <option>Pending</option>
        </select>
        {filtered && <button className="btn-ghost" onClick={clearFilters}><X size={16} /> Clear</button>}
      </div>

      <section className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20 text-velvet"><Loader2 className="animate-spin" size={28} /></div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-800">{error}</p>
            <button className="btn-primary mt-4" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
          </div>
        ) : result.entries.length === 0 ? (
          <p className="p-10 text-center text-sm text-ink/60">
            {filtered ? 'No package customers match these filters.' : 'No package customers yet. Click Add package customer to create the first one.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[68rem] text-sm">
              <thead>
                <tr className="border-b border-velvet/10 bg-cream text-left text-xs text-ink/60">
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-3 py-3 font-medium">Package</th>
                  <th className="px-3 py-3 font-medium">Duration</th>
                  <th className="px-3 py-3 text-right font-medium">Price</th>
                  <th className="px-3 py-3 text-right font-medium">Paid</th>
                  <th className="px-3 py-3 text-right font-medium">Pending</th>
                  <th className="px-3 py-3 font-medium">Payment</th>
                  <th className="px-3 py-3 font-medium">Recorded by</th>
                  <th className="px-5 py-3 text-right font-medium">Edit</th>
                </tr>
              </thead>
              <tbody>
                {result.entries.map((e) => {
                  const [stateLabel, stateStyle] = subscriptionState(e);
                  return (
                    <tr key={e._id} className="border-b border-velvet/5 align-top hover:bg-gold/10">
                      <td className="px-5 py-3">
                        <div className="font-semibold">{e.customerName}</div>
                        <div className="mt-0.5 max-w-[14rem] truncate text-xs text-ink/55" title={e.packageItems}>{e.packageItems}</div>
                        {e.notes && <div className="max-w-[14rem] truncate text-xs italic text-ink/45" title={e.notes}>{e.notes}</div>}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium">{e.planType}</div>
                        <div className="text-xs text-ink/60">{e.packageTiming}</div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="whitespace-nowrap text-xs">{formatDate(e.startDate)} to {formatDate(e.endDate)}</div>
                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${stateStyle}`}>{stateLabel}</span>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        <div className="font-semibold">{formatCurrency(e.finalPrice)}</div>
                        {e.discountAmount > 0 && (
                          <div className="text-xs text-ink/50">
                            <span className="line-through">{formatCurrency(e.packagePrice)}</span>{' '}
                            {e.discountType === 'Percentage' ? `−${e.discountValue}%` : `−${formatCurrency(e.discountAmount)}`}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(e.paidAmount)}</td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatCurrency(e.pendingAmount)}</td>
                      <td className="px-3 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PAYMENT_STYLE[e.paymentStatus]}`}>{e.paymentStatus}</span>
                        <div className="mt-1 text-xs text-ink/55">{e.paymentMode}</div>
                      </td>
                      <td className="px-3 py-3 text-xs text-ink/70">
                        <div>Added by <b>{e.createdBy?.name || '—'}</b></div>
                        {e.updatedBy?.name && new Date(e.updatedAt).getTime() - new Date(e.createdAt).getTime() > 1000 && (
                          <div className="mt-0.5">Updated by <b>{e.updatedBy.name}</b></div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button className="rounded-lg p-2 text-velvet hover:bg-velvet/10" onClick={() => setModal({ entry: e })} aria-label={`Edit package for ${e.customerName}`}><Pencil size={16} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && result.total > 0 && (
          <div className="flex items-center justify-between border-t border-velvet/10 px-5 py-3 text-sm">
            <span className="text-ink/60">Page {page} of {result.pages} · {result.total} {result.total === 1 ? 'record' : 'records'}</span>
            <div className="flex gap-2">
              <button className="btn-ghost !px-3 !py-1.5" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}><ChevronLeft size={16} /> Previous</button>
              <button className="btn-ghost !px-3 !py-1.5" onClick={() => setPage((p) => p + 1)} disabled={page >= result.pages}>Next <ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </section>

      {modal && <PackageFormModal entry={modal.entry} onClose={() => setModal(null)} onSaved={handleSaved} />}
    </div>
  );
}
