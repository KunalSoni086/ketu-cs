import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FileText, Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ExpenseFormModal, { PAYMENT_METHODS } from '../components/ExpenseFormModal.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { expenseApi, getErrorMessage } from '../services/api.js';
import { formatCurrency, formatDate } from '../utils/currency.js';

const PAGE_SIZE = 10;

export default function Expenses() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [method, setMethod] = useState('');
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
    expenseApi
      .list({ page, limit: PAGE_SIZE, search: debounced || undefined, paymentMethod: method || undefined, from: from || undefined, to: to || undefined })
      .then((d) => active && setResult(d))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page, debounced, method, from, to, reloadKey]);

  const handleSaved = (entry, wasEditing) => {
    setModal(null);
    toast.success(wasEditing ? 'Expense updated.' : `Expense "${entry.title}" added.`);
    if (!wasEditing) setPage(1);
    setReloadKey((k) => k + 1);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await expenseApi.remove(toDelete._id);
      toast.success('Expense deleted.');
      setToDelete(null);
      if (result.entries.length === 1 && page > 1) setPage((p) => p - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const filtered = Boolean(debounced || method || from || to);
  const clearFilters = () => {
    setSearch('');
    setDebounced('');
    setMethod('');
    setFrom('');
    setTo('');
    setPage(1);
  };
  const s = result.summary;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-velvet">Daily expenses</h2>
          <p className="text-sm text-ink/60">Record what the cafe spends each day, with the bill attached.</p>
        </div>
        <button className="btn-primary" onClick={() => setModal({ entry: null })}><Plus size={16} /> Add expense</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <div className="text-sm text-ink/60">Today's expenses</div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">{s ? formatCurrency(s.today) : '—'}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-ink/60">This month</div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">{s ? formatCurrency(s.month) : '—'}</div>
        </div>
        <div className="card p-5">
          <div className="text-sm text-ink/60">{filtered ? 'Total for filters' : 'All expenses'}</div>
          <div className="font-display text-2xl font-bold text-velvet tabular-nums">{formatCurrency(result.filteredTotal)}</div>
          <div className="text-xs text-ink/55">{result.total} {result.total === 1 ? 'entry' : 'entries'}</div>
        </div>
      </div>

      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
          <input className="input pl-10" placeholder="Search title, vendor or paid by" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search expenses" />
        </div>
        <select className="input lg:w-44" value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }} aria-label="Filter by payment method">
          <option value="">All methods</option>
          {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <div className="flex items-center gap-2">
          <input type="date" className="input lg:w-40" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} aria-label="From date" />
          <span className="text-xs text-ink/50">to</span>
          <input type="date" className="input lg:w-40" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} aria-label="To date" />
        </div>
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
            {filtered ? 'No expenses match these filters.' : 'No expenses yet. Click Add expense to record the first one.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[60rem] text-sm">
              <thead>
                <tr className="border-b border-velvet/10 bg-cream text-left text-xs text-ink/60">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Expense</th>
                  <th className="px-3 py-3 font-medium">Method</th>
                  <th className="px-3 py-3 text-right font-medium">Amount</th>
                  <th className="px-3 py-3 font-medium">Paid by</th>
                  <th className="px-3 py-3 font-medium">Bill</th>
                  <th className="px-3 py-3 font-medium">Recorded by</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {result.entries.map((e) => (
                  <tr key={e._id} className="border-b border-velvet/5 align-top hover:bg-gold/10">
                    <td className="whitespace-nowrap px-5 py-3">{formatDate(e.expenseDate)}</td>
                    <td className="px-3 py-3">
                      <div className="font-semibold">{e.title}</div>
                      {e.vendor && <div className="text-xs text-ink/55">{e.vendor}</div>}
                      {e.notes && <div className="mt-0.5 max-w-[15rem] truncate text-xs text-ink/55" title={e.notes}>{e.notes}</div>}
                    </td>
                    <td className="px-3 py-3"><span className="rounded-full bg-velvet/10 px-2.5 py-1 text-xs font-medium text-velvet">{e.paymentMethod}</span></td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatCurrency(e.amount)}</td>
                    <td className="px-3 py-3">{e.paidBy}</td>
                    <td className="px-3 py-3">
                      {e.receipt?.fileName ? (
                        <a href={expenseApi.receiptUrl(e._id)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-velvet underline-offset-2 hover:underline">
                          <FileText size={14} /> View
                        </a>
                      ) : (
                        <span className="text-ink/40">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs text-ink/70">
                      <div>Added by <b>{e.createdBy?.name || '—'}</b></div>
                      {e.updatedBy?.name && new Date(e.updatedAt).getTime() - new Date(e.createdAt).getTime() > 1000 && (
                        <div className="mt-0.5">Updated by <b>{e.updatedBy.name}</b></div>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button className="rounded-lg p-2 text-velvet hover:bg-velvet/10" onClick={() => setModal({ entry: e })} aria-label={`Edit ${e.title}`}><Pencil size={16} /></button>
                        <button className="rounded-lg p-2 text-red-700 hover:bg-red-50" onClick={() => setToDelete(e)} aria-label={`Delete ${e.title}`}><Trash2 size={16} /></button>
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

      {modal && <ExpenseFormModal entry={modal.entry} onClose={() => setModal(null)} onSaved={handleSaved} />}
      {toDelete && (
        <ConfirmDialog
          title="Delete this expense?"
          message={`"${toDelete.title}" (${formatDate(toDelete.expenseDate)}, ${formatCurrency(toDelete.amount)}) and its attached bill will be removed permanently.`}
          confirmLabel="Delete"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
