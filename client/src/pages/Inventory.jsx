import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getErrorMessage, inventoryApi } from '../services/api.js';
import { formatCurrency, formatDate, formatQuantity, toInputDate, todayInput } from '../utils/currency.js';

const PAGE_SIZE = 10;
const emptyForm = () => ({ itemName: '', quantity: '', purchasePrice: '', purchaseDate: todayInput(), notes: '', purchaseLocation: '' });

function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {error ? <p className="mt-1 text-xs text-red-700">{error}</p> : hint ? <p className="mt-1 text-xs text-ink/50">{hint}</p> : null}
    </div>
  );
}

export default function Inventory() {
  const toast = useToast();

  // form
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [suggestions, setSuggestions] = useState({ itemNames: [], locations: [] });

  // list
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ entries: [], pages: 1, total: 0, totalSpend: 0 });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const loadSuggestions = useCallback(() => {
    inventoryApi.suggestions().then(setSuggestions).catch(() => {});
  }, []);

  useEffect(() => {
    loadSuggestions();
  }, [loadSuggestions]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setListError('');
    inventoryApi
      .list({ page, limit: PAGE_SIZE, search: debounced || undefined, from: from || undefined, to: to || undefined })
      .then((d) => active && setResult(d))
      .catch((err) => active && setListError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [page, debounced, from, to, reloadKey]);

  const total = useMemo(() => {
    const q = Number(form.quantity);
    const p = Number(form.purchasePrice);
    return q > 0 && p >= 0 && form.purchasePrice !== '' ? q * p : null;
  }, [form.quantity, form.purchasePrice]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.itemName.trim()) e.itemName = 'Enter the item name.';
    if (!(Number(form.quantity) > 0)) e.quantity = 'Quantity must be greater than 0.';
    if (form.purchasePrice === '' || !(Number(form.purchasePrice) >= 0)) e.purchasePrice = 'Enter the price (0 or more).';
    if (!form.purchaseDate) e.purchaseDate = 'Choose the purchase date.';
    else if (form.purchaseDate > todayInput()) e.purchaseDate = 'Date cannot be in the future.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const resetForm = () => {
    setForm(emptyForm());
    setErrors({});
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    const payload = {
      itemName: form.itemName.trim(),
      quantity: Number(form.quantity),
      purchasePrice: Number(form.purchasePrice),
      purchaseDate: form.purchaseDate,
      notes: form.notes.trim(),
      purchaseLocation: form.purchaseLocation.trim(),
    };
    try {
      if (editingId) {
        await inventoryApi.update(editingId, payload);
        toast.success('Inventory entry updated.');
      } else {
        await inventoryApi.create(payload);
        toast.success(`${payload.itemName} added to inventory.`);
      }
      resetForm();
      setPage(1);
      setReloadKey((k) => k + 1);
      loadSuggestions();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (entry) => {
    setEditingId(entry._id);
    setErrors({});
    setForm({
      itemName: entry.itemName,
      quantity: String(entry.quantity),
      purchasePrice: String(entry.purchasePrice),
      purchaseDate: toInputDate(entry.purchaseDate),
      notes: entry.notes || '',
      purchaseLocation: entry.purchaseLocation || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await inventoryApi.remove(toDelete._id);
      toast.success('Entry deleted.');
      if (editingId === toDelete._id) resetForm();
      setToDelete(null);
      if (result.entries.length === 1 && page > 1) setPage((p) => p - 1);
      else setReloadKey((k) => k + 1);
      loadSuggestions();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const filtered = Boolean(debounced || from || to);
  const clearFilters = () => {
    setSearch('');
    setDebounced('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[24rem_minmax(0,1fr)]">
      {/* Form */}
      <form onSubmit={handleSubmit} className="card h-fit space-y-4 p-5 xl:sticky xl:top-[4.75rem]" noValidate>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-velvet">{editingId ? 'Edit purchase' : 'Add purchase'}</h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-velvet hover:bg-velvet/5">
              <X size={14} /> Cancel edit
            </button>
          )}
        </div>

        <Field label="Item Name" htmlFor="itemName" error={errors.itemName}>
          <input id="itemName" list="item-names" className="input" value={form.itemName} onChange={set('itemName')} maxLength={100} placeholder="e.g. Basmati rice" autoComplete="off" />
          <datalist id="item-names">{suggestions.itemNames.map((n) => <option key={n} value={n} />)}</datalist>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantity" htmlFor="quantity" error={errors.quantity}>
            <input id="quantity" type="number" inputMode="decimal" min="0" step="any" className="input" value={form.quantity} onChange={set('quantity')} placeholder="0" />
          </Field>
          <Field label="Purchase Price (₹)" htmlFor="purchasePrice" error={errors.purchasePrice} hint="Per unit">
            <input id="purchasePrice" type="number" inputMode="decimal" min="0" step="any" className="input" value={form.purchasePrice} onChange={set('purchasePrice')} placeholder="0" />
          </Field>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-gold/15 px-4 py-2.5 text-sm">
          <span className="text-ink/70">Total cost</span>
          <span className="font-display text-lg font-bold text-velvet tabular-nums">{total === null ? '—' : formatCurrency(total)}</span>
        </div>

        <Field label="Purchase Date" htmlFor="purchaseDate" error={errors.purchaseDate}>
          <input id="purchaseDate" type="date" max={todayInput()} className="input" value={form.purchaseDate} onChange={set('purchaseDate')} />
        </Field>

        <Field label="Purchase Location" htmlFor="purchaseLocation">
          <input id="purchaseLocation" list="locations" className="input" value={form.purchaseLocation} onChange={set('purchaseLocation')} maxLength={100} placeholder="e.g. Local market" autoComplete="off" />
          <datalist id="locations">{suggestions.locations.map((n) => <option key={n} value={n} />)}</datalist>
        </Field>

        <Field label="Notes" htmlFor="notes">
          <textarea id="notes" rows={3} className="input resize-none" value={form.notes} onChange={set('notes')} maxLength={500} placeholder="Optional" />
        </Field>

        <button type="submit" disabled={saving} className="btn-primary w-full py-3">
          {saving ? <Loader2 size={16} className="animate-spin" /> : editingId ? <Save size={16} /> : <Plus size={16} />}
          {saving ? 'Saving…' : editingId ? 'Update entry' : 'Add to inventory'}
        </button>
      </form>

      {/* List */}
      <div className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-velvet">Purchase records</h2>
            <p className="text-sm text-ink/60">
              {result.total} {result.total === 1 ? 'entry' : 'entries'}{filtered ? ' match' : ''} · {formatCurrency(result.totalSpend)} spent
            </p>
          </div>
          <Link to="/inventory/dashboard" className="btn-ghost"><BarChart3 size={16} /> Inventory dashboard</Link>
        </div>

        <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
            <input className="input pl-10" placeholder="Search item or location" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search inventory" />
          </div>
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
          ) : listError ? (
            <div className="p-8 text-center">
              <p className="text-sm text-red-800">{listError}</p>
              <button className="btn-primary mt-4" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
            </div>
          ) : result.entries.length === 0 ? (
            <p className="p-10 text-center text-sm text-ink/60">
              {filtered ? 'No entries match these filters.' : 'No purchases recorded yet. Use the form to add your first item.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[46rem] text-sm">
                <thead>
                  <tr className="border-b border-velvet/10 bg-cream text-left text-xs text-ink/60">
                    <th className="px-5 py-3 font-medium">Item</th>
                    <th className="px-3 py-3 font-medium">Date</th>
                    <th className="px-3 py-3 text-right font-medium">Qty</th>
                    <th className="px-3 py-3 text-right font-medium">Price</th>
                    <th className="px-3 py-3 text-right font-medium">Total</th>
                    <th className="px-3 py-3 font-medium">Location</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {result.entries.map((e) => (
                    <tr key={e._id} className={`border-b border-velvet/5 align-top hover:bg-gold/10 ${editingId === e._id ? 'bg-gold/15' : ''}`}>
                      <td className="px-5 py-3">
                        <div className="font-semibold">{e.itemName}</div>
                        {e.notes && <div className="mt-0.5 max-w-[16rem] truncate text-xs text-ink/55" title={e.notes}>{e.notes}</div>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">{formatDate(e.purchaseDate)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatQuantity(e.quantity)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(e.purchasePrice)}</td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">{formatCurrency(e.totalCost)}</td>
                      <td className="px-3 py-3 text-ink/70">{e.purchaseLocation || '—'}</td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          <button className="rounded-lg p-2 text-velvet hover:bg-velvet/10" onClick={() => startEdit(e)} aria-label={`Edit ${e.itemName}`}><Pencil size={16} /></button>
                          <button className="rounded-lg p-2 text-red-700 hover:bg-red-50" onClick={() => setToDelete(e)} aria-label={`Delete ${e.itemName}`}><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !listError && result.total > 0 && (
            <div className="flex items-center justify-between border-t border-velvet/10 px-5 py-3 text-sm">
              <span className="text-ink/60">Page {page} of {result.pages}</span>
              <div className="flex gap-2">
                <button className="btn-ghost !px-3 !py-1.5" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}><ChevronLeft size={16} /> Previous</button>
                <button className="btn-ghost !px-3 !py-1.5" onClick={() => setPage((p) => p + 1)} disabled={page >= result.pages}>Next <ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </section>
      </div>

      {toDelete && (
        <ConfirmDialog
          title="Delete this entry?"
          message={`${toDelete.itemName} (${formatDate(toDelete.purchaseDate)}, ${formatCurrency(toDelete.totalCost)}) will be removed permanently.`}
          confirmLabel="Delete"
          busy={deleting}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
