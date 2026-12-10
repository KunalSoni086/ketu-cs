import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Search, X } from 'lucide-react';
import PendingFormModal from '../components/PendingFormModal.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage, pendingApi } from '../services/api.js';
import { formatCurrency, formatDate } from '../utils/currency.js';

const PAGE_SIZE = 10;
const TABS = [['', 'All'], ['pending', 'Pending'], ['paid', 'Paid']];

function StatusBadge({ status }) {
  return status === 'paid' ? (
    <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-800">Paid</span>
  ) : (
    <span className="rounded-full bg-gold/30 px-2.5 py-1 text-xs font-semibold text-velvet-deep">Pending</span>
  );
}

export default function Pending() {
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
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
    pendingApi
      .list({ page, limit: PAGE_SIZE, status: status || undefined, search: debounced || undefined, from: from || undefined, to: to || undefined })
      .then((d) => active && setResult(d))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page, status, debounced, from, to, reloadKey]);

  const handleSaved = (entry, wasEditing) => {
    setModal(null);
    toast.success(wasEditing ? 'Entry updated.' : `Entry for ${entry.personName} added.`);
    if (!wasEditing) setPage(1);
    setReloadKey((k) => k + 1);
  };

  const filtered = Boolean(debounced || from || to);
  const clearFilters = () => {
    setSearch('');
    setDebounced('');
    setFrom('');
    setTo('');
    setPage(1);
  };
  const s = result.summary;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-velvet">Pending payments</h2>
          <p className="text-sm text-ink/60">Track who is owed money and what has been paid.</p>
        </div>
        <button className="btn-primary" onClick={() => setModal({ entry: null })}><Plus size={16} /> Add entry</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="text-sm text-ink/60">Total pending</div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">{s ? formatCurrency(s.pending.amount) : '—'}</div>
          <div className="text-xs text-ink/55">{s ? `${s.pending.count} ${s.pending.count === 1 ? 'entry' : 'entries'}` : ''}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-ink/60">Total paid</div>
          <div className="font-display text-2xl font-bold text-green-800 tabular-nums">{s ? formatCurrency(s.paid.amount) : '—'}</div>
          <div className="text-xs text-ink/55">{s ? `${s.paid.count} ${s.paid.count === 1 ? 'entry' : 'entries'}` : ''}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-ink/60">All entries</div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">{s ? formatCurrency(s.pending.amount + s.paid.amount) : '—'}</div>
          <div className="text-xs text-ink/55">{s ? `${s.pending.count + s.paid.count} total` : ''}</div>
        </div>
      </div>

      <div className="card space-y-3 p-4">
        <div className="flex gap-2 overflow-x-auto">
          {TABS.map(([value, label]) => (
            <button
              key={label}
              onClick={() => { setStatus(value); setPage(1); }}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${
                status === value ? 'bg-velvet text-cream-light shadow-soft' : 'bg-cream text-velvet ring-1 ring-velvet/15 hover:bg-velvet/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
            <input className="input pl-10" placeholder="Search name, designation or contact" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search" />
          </div>
          <div className="flex items-center gap-2">
            <input type="date" className="input lg:w-40" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} aria-label="From date" />
            <span className="text-xs text-ink/50">to</span>
            <input type="date" className="input lg:w-40" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} aria-label="To date" />
          </div>
          {filtered && <button className="btn-ghost" onClick={clearFilters}><X size={16} /> Clear</button>}
        </div>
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
            {filtered || status ? 'No entries match these filters.' : 'No entries yet. Click Add entry to record the first one.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[50rem] text-sm">
              <thead>
                <tr className="border-b border-velvet/10 bg-cream text-left text-xs text-ink/60">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Person</th>
                  <th className="px-3 py-3 font-medium">Designation</th>
                  <th className="px-3 py-3 font-medium">Payment notes</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 text-right font-medium">Amount</th>
                  <th className="px-5 py-3 text-right font-medium">Edit</th>
                </tr>
              </thead>
              <tbody>
                {result.entries.map((e) => (
                  <tr key={e._id} className="border-b border-velvet/5 align-top hover:bg-gold/10">
                    <td className="whitespace-nowrap px-5 py-3">{formatDate(e.date)}</td>
                    <td className="px-3 py-3">
                      <div className="font-semibold">{e.personName}</div>
                      {e.contactNo && <div className="text-xs text-ink/55">{e.contactNo}</div>}
                    </td>
                    <td className="px-3 py-3">{e.designation}</td>
                    <td className="max-w-[14rem] px-3 py-3 text-ink/70"><div className="truncate" title={e.paymentNotes}>{e.paymentNotes || '—'}</div></td>
                    <td className="px-3 py-3"><StatusBadge status={e.status} /></td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatCurrency(e.totalAmount)}</td>
                    <td className="px-5 py-3 text-right">
                      <button className="rounded-lg p-2 text-velvet hover:bg-velvet/10" onClick={() => setModal({ entry: e })} aria-label={`Edit entry for ${e.personName}`}><Pencil size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && result.total > 0 && (
          <div className="flex items-center justify-between border-t border-velvet/10 px-5 py-3 text-sm">
            <span className="text-ink/60">Page {page} of {result.pages}</span>
            <div className="flex gap-2">
              <button className="btn-ghost !px-3 !py-1.5" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}><ChevronLeft size={16} /> Previous</button>
              <button className="btn-ghost !px-3 !py-1.5" onClick={() => setPage((p) => p + 1)} disabled={page >= result.pages}>Next <ChevronRight size={16} /></button>
            </div>
          </div>
        )}
      </section>

      {modal && <PendingFormModal entry={modal.entry} onClose={() => setModal(null)} onSaved={handleSaved} />}
    </div>
  );
}
