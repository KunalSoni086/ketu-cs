import { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, Loader2, Paperclip, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { expenseApi, getErrorMessage } from '../services/api.js';
import { toInputDate, todayInput } from '../utils/currency.js';

export const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Cheque', 'Other'];
const MAX_BYTES = 3 * 1024 * 1024;
const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
const ALLOWED = ACCEPT.split(',');

const formatSize = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

function Field({ label, optional, error, htmlFor, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label} {optional && <span className="font-normal text-ink/45">(optional)</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}

export default function ExpenseFormModal({ entry, onClose, onSaved }) {
  const { user } = useAuth();
  const editing = Boolean(entry);
  const fileInput = useRef(null);

  const [form, setForm] = useState(() => ({
    title: entry?.title || '',
    amount: entry ? String(entry.amount) : '',
    paymentMethod: entry?.paymentMethod || 'Cash',
    expenseDate: entry ? toInputDate(entry.expenseDate) : todayInput(),
    vendor: entry?.vendor || '',
    paidBy: entry?.paidBy || user?.name || '',
    notes: entry?.notes || '',
  }));
  const [file, setFile] = useState(null);
  const [removeExisting, setRemoveExisting] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

  const existing = editing && entry.receipt && entry.receipt.fileName ? entry.receipt : null;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saving, onClose]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    let message;
    if (!ALLOWED.includes(f.type)) message = 'Use a JPG, PNG, WEBP or PDF file.';
    else if (f.size > MAX_BYTES) message = 'File is larger than 3 MB.';
    if (message) {
      setErrors((x) => ({ ...x, receipt: message }));
      e.target.value = '';
      return;
    }
    setErrors((x) => ({ ...x, receipt: undefined }));
    setFile(f);
  };

  const clearFile = () => {
    setFile(null);
    if (fileInput.current) fileInput.current.value = '';
  };

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Enter the expense title.';
    if (!(Number(form.amount) > 0)) e.amount = 'Amount must be greater than 0.';
    if (!form.expenseDate) e.expenseDate = 'Choose the expense date.';
    else if (form.expenseDate > todayInput()) e.expenseDate = 'Date cannot be in the future.';
    if (!form.paidBy.trim()) e.paidBy = 'Enter who paid.';
    setErrors((prev) => ({ receipt: prev.receipt, ...e }));
    return Object.keys(e).length === 0 && !errors.receipt;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    setServerError('');

    const body = new FormData();
    body.append('title', form.title.trim());
    body.append('amount', form.amount);
    body.append('paymentMethod', form.paymentMethod);
    body.append('expenseDate', form.expenseDate);
    body.append('vendor', form.vendor.trim());
    body.append('paidBy', form.paidBy.trim());
    body.append('notes', form.notes.trim());
    if (file) body.append('receipt', file);
    else if (removeExisting) body.append('removeReceipt', 'true');

    try {
      const d = editing ? await expenseApi.update(entry._id, body) : await expenseApi.create(body);
      onSaved(d.entry, editing);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-velvet-deep/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={editing ? 'Edit expense' : 'Add expense'}>
      <form onSubmit={submit} noValidate className="flex max-h-[94vh] w-full max-w-xl animate-slideUp flex-col rounded-t-3xl bg-cream-light shadow-lift sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-velvet/10 px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-velvet">{editing ? 'Edit expense' : 'Add expense'}</h2>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg p-1.5 hover:bg-velvet/5 disabled:opacity-40" aria-label="Close"><X size={20} /></button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <Field label="Expense Title" htmlFor="e-title" error={errors.title}>
            <input id="e-title" className="input" value={form.title} onChange={set('title')} maxLength={120} placeholder="e.g. Milk and eggs" autoFocus />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount (₹)" htmlFor="e-amount" error={errors.amount}>
              <input id="e-amount" type="number" inputMode="decimal" min="0" step="any" className="input" value={form.amount} onChange={set('amount')} placeholder="0" />
            </Field>
            <Field label="Payment Method" htmlFor="e-method">
              <select id="e-method" className="input" value={form.paymentMethod} onChange={set('paymentMethod')}>
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Expense Date" htmlFor="e-date" error={errors.expenseDate}>
              <input id="e-date" type="date" max={todayInput()} className="input" value={form.expenseDate} onChange={set('expenseDate')} />
            </Field>
            <Field label="Paid By" htmlFor="e-paidby" error={errors.paidBy}>
              <input id="e-paidby" className="input" value={form.paidBy} onChange={set('paidBy')} maxLength={100} autoComplete="off" />
            </Field>
          </div>

          <Field label="Vendor / Supplier" optional htmlFor="e-vendor">
            <input id="e-vendor" className="input" value={form.vendor} onChange={set('vendor')} maxLength={120} autoComplete="off" />
          </Field>

          <Field label="Description / Notes" htmlFor="e-notes">
            <textarea id="e-notes" rows={3} className="input resize-none" value={form.notes} onChange={set('notes')} maxLength={1000} />
          </Field>

          <Field label="Upload Bill / Receipt" optional htmlFor="e-receipt" error={errors.receipt}>
            {existing && !removeExisting && !file && (
              <div className="mb-2 flex items-center gap-3 rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-velvet/10">
                <FileText size={18} className="shrink-0 text-velvet" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{existing.fileName}</div>
                  <div className="text-xs text-ink/55">{formatSize(existing.size)} · current file</div>
                </div>
                <a href={expenseApi.receiptUrl(entry._id)} target="_blank" rel="noopener noreferrer" className="rounded-lg p-2 text-velvet hover:bg-velvet/10" aria-label="View current receipt"><ExternalLink size={16} /></a>
                <button type="button" onClick={() => setRemoveExisting(true)} className="rounded-lg p-2 text-red-700 hover:bg-red-50" aria-label="Remove current receipt"><Trash2 size={16} /></button>
              </div>
            )}
            {existing && removeExisting && !file && (
              <p className="mb-2 flex items-center justify-between rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">
                Current file will be removed when you save.
                <button type="button" className="font-semibold underline" onClick={() => setRemoveExisting(false)}>Undo</button>
              </p>
            )}

            {file ? (
              <div className="flex items-center gap-3 rounded-xl bg-gold/15 px-3 py-2.5 text-sm">
                <Paperclip size={18} className="shrink-0 text-velvet" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{file.name}</div>
                  <div className="text-xs text-ink/55">{formatSize(file.size)}{existing ? ' · replaces the current file' : ''}</div>
                </div>
                <button type="button" onClick={clearFile} className="rounded-lg p-2 hover:bg-velvet/10" aria-label="Remove selected file"><X size={16} /></button>
              </div>
            ) : (
              <input
                ref={fileInput}
                id="e-receipt"
                type="file"
                accept={ACCEPT}
                onChange={pickFile}
                className="block w-full cursor-pointer rounded-xl border border-dashed border-velvet/25 bg-cream-light p-2.5 text-sm file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-velvet file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-cream-light"
              />
            )}
            <p className="mt-1 text-xs text-ink/50">JPG, PNG, WEBP or PDF, up to 3 MB.</p>
          </Field>

          {/* <p className="rounded-xl bg-cream px-3 py-2 text-xs text-ink/60">
            {editing
              ? <>Added by <b>{entry.createdBy?.name || 'unknown'}</b>. Saving will record <b>{user?.name}</b> as the person who updated it.</>
              : <>This expense will be recorded as added by <b>{user?.name}</b>.</>}
          </p> */}

          {serverError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">{serverError}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-velvet/10 px-6 py-4">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : editing ? 'Save changes' : 'Add expense'}
          </button>
        </div>
      </form>
    </div>
  );
}
