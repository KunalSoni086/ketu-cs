import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import PayoutFormModal, { PAYMENT_MODES, PAYMENT_TYPES } from '../components/PayoutFormModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage, payoutApi } from '../services/api.js';
import { formatCurrency, formatDate } from '../utils/currency.js';

const PAGE_SIZE = 10;

const TYPE_STYLE = {
  'Staff Advance': 'bg-gold/30 text-velvet-deep',
  'Staff Salary': 'bg-green-100 text-green-800',
  'Owner Withdrawal': 'bg-velvet/15 text-velvet',
  'Petty Cash': 'bg-ink/10 text-ink/80',
  'Other Payment': 'bg-cream text-ink/70 ring-1 ring-velvet/15',
};

function PayoutsContent() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [type, setType] = useState('');
  const [mode, setMode] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ entries: [], pages: 1, total: 0, filteredTotal: 0, summary: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [modal, setModal] = useState(null); // null | { entry: object | null }
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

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
    payoutApi
      .list({ page, limit: PAGE_SIZE, search: debounced || undefined, paymentType: type || undefined, paymentMode: mode || undefined, from: from || undefined, to: to || undefined })
      .then((d) => active && setResult(d))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page, debounced, type, mode, from, to, reloadKey]);

  const handleSaved = (entry, wasEditing) => {
    setModal(null);
    toast.success(wasEditing ? 'Payout updated.' : `Payout to ${entry.receiverName} added.`);
    if (!wasEditing) setPage(1);
    setReloadKey((k) => k + 1);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await payoutApi.remove(toDelete._id);
      toast.success('Payout deleted.');
      setToDelete(null);
      if (result.entries.length === 1 && page > 1) setPage((p) => p - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const filtered = Boolean(debounced || type || mode || from || to);
  const clearFilters = () => {
    setSearch('');
    setDebounced('');
    setType('');
    setMode('');
    setFrom('');
    setTo('');
    setPage(1);
  };
  const s = result.summary;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-velvet">Payouts</h2>
          <p className="text-sm text-ink/60">Salaries, advances, withdrawals and other money paid out.</p>
        </div>
        <button className="btn-primary" onClick={() => setModal({ entry: null })}><Plus size={16} /> Add payout</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="text-sm text-ink/60">Paid out today</div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">{s ? formatCurrency(s.today) : '—'}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-ink/60">Paid out this month</div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">{s ? formatCurrency(s.month) : '—'}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-ink/60">{filtered ? 'Total for filters' : 'All payouts'}</div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">{formatCurrency(result.filteredTotal)}</div>
          <div className="text-xs text-ink/55">{result.total} {result.total === 1 ? 'entry' : 'entries'}</div>
        </div>
      </div>

      <div className="card space-y-3 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
            <input className="input pl-10" placeholder="Search receiver, designation or purpose" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search payouts" />
          </div>
          <select className="input lg:w-48" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} aria-label="Filter by payment type">
            <option value="">All types</option>
            {PAYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="input lg:w-36" value={mode} onChange={(e) => { setMode(e.target.value); setPage(1); }} aria-label="Filter by payment mode">
            <option value="">All modes</option>
            {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" className="input w-40" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} aria-label="From date" />
          <span className="text-xs text-ink/50">to</span>
          <input type="date" className="input w-40" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} aria-label="To date" />
          {filtered && <button className="btn-ghost" onClick={clearFilters}><X size={16} /> Clear filters</button>}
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
            {filtered ? 'No payouts match these filters.' : 'No payouts yet. Click Add payout to record the first one.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-sm">
              <thead>
                <tr className="border-b border-velvet/10 bg-cream text-left text-xs text-ink/60">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Type</th>
                  <th className="px-3 py-3 font-medium">Receiver</th>
                  <th className="px-3 py-3 font-medium">Mode</th>
                  <th className="px-3 py-3 text-right font-medium">Amount</th>
                  <th className="px-3 py-3 font-medium">Purpose</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.entries.map((e) => (
                  <tr key={e._id} className="border-b border-velvet/5 align-top hover:bg-gold/10">
                    <td className="whitespace-nowrap px-5 py-3">{formatDate(e.paymentDate)}</td>
                    <td className="px-3 py-3"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TYPE_STYLE[e.paymentType]}`}>{e.paymentType}</span></td>
                    <td className="px-3 py-3">
                      <div className="font-semibold">{e.receiverName}</div>
                      {e.receiverDesignation && <div className="text-xs text-ink/55">{e.receiverDesignation}</div>}
                    </td>
                    <td className="px-3 py-3">{e.paymentMode}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatCurrency(e.amount)}</td>
                    <td className="max-w-[16rem] px-3 py-3 text-ink/70"><div className="truncate" title={e.purpose}>{e.purpose || '—'}</div></td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button className="rounded-lg p-2 text-velvet hover:bg-velvet/10" onClick={() => setModal({ entry: e })} aria-label={`Edit payout to ${e.receiverName}`}><Pencil size={16} /></button>
                        <button className="rounded-lg p-2 text-red-700 hover:bg-red-50" onClick={() => setToDelete(e)} aria-label={`Delete payout to ${e.receiverName}`}><Trash2 size={16} /></button>
                      </div>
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

      {modal && <PayoutFormModal entry={modal.entry} onClose={() => setModal(null)} onSaved={handleSaved} />}
      {toDelete && (
        <ConfirmDialog
          title="Delete this payout?"
          message={`${toDelete.paymentType} of ${formatCurrency(toDelete.amount)} to ${toDelete.receiverName} (${formatDate(toDelete.paymentDate)}) will be removed permanently.`}
          confirmLabel="Delete"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}

// Only the allowed admin sees this page. The server enforces it too (403), this just avoids a dead page.
export default function Payouts() {
  const { user } = useAuth();
  if (!user?.canViewPayouts) return <Navigate to="/billing" replace />;
  return <PayoutsContent />;
}
