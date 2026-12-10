import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { getErrorMessage, pendingApi } from '../services/api.js';
import { toInputDate, todayInput } from '../utils/currency.js';

const fromEntry = (e) =>
  e
    ? {
        date: toInputDate(e.date),
        designation: e.designation,
        personName: e.personName,
        contactNo: e.contactNo || '',
        status: e.status,
        paymentNotes: e.paymentNotes || '',
        totalAmount: String(e.totalAmount),
      }
    : { date: todayInput(), designation: '', personName: '', contactNo: '', status: 'pending', paymentNotes: '', totalAmount: '' };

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

export default function PendingFormModal({ entry, onClose, onSaved }) {
  const [form, setForm] = useState(() => fromEntry(entry));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');
  const editing = Boolean(entry);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saving, onClose]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.date) e.date = 'Choose a date.';
    if (!form.designation.trim()) e.designation = 'Enter the designation.';
    if (!form.personName.trim()) e.personName = 'Enter the person name.';
    if (form.contactNo.trim()) {
      const digits = form.contactNo.replace(/\D/g, '').length;
      if (!/^[+()\d\s-]{7,20}$/.test(form.contactNo.trim()) || digits < 7 || digits > 15) e.contactNo = 'Enter a valid contact number.';
    }
    if (!(Number(form.totalAmount) > 0)) e.totalAmount = 'Amount must be greater than 0.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    setServerError('');
    const payload = {
      date: form.date,
      designation: form.designation.trim(),
      personName: form.personName.trim(),
      contactNo: form.contactNo.trim(),
      status: form.status,
      paymentNotes: form.paymentNotes.trim(),
      totalAmount: Number(form.totalAmount),
    };
    try {
      const d = editing ? await pendingApi.update(entry._id, payload) : await pendingApi.create(payload);
      onSaved(d.entry, editing);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-velvet-deep/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={editing ? 'Edit entry' : 'Add entry'}>
      <form onSubmit={submit} noValidate className="flex max-h-[94vh] w-full max-w-lg animate-slideUp flex-col rounded-t-3xl bg-cream-light shadow-lift sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-velvet/10 px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-velvet">{editing ? 'Edit entry' : 'Add pending entry'}</h2>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg p-1.5 hover:bg-velvet/5 disabled:opacity-40" aria-label="Close"><X size={20} /></button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <Field label="Date" htmlFor="p-date" error={errors.date}>
            <input id="p-date" type="date" className="input" value={form.date} onChange={set('date')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Designation" htmlFor="p-designation" error={errors.designation}>
              <input id="p-designation" className="input" value={form.designation} onChange={set('designation')} maxLength={80} placeholder="e.g. Supplier, Cook" />
            </Field>
            <Field label="Person Name" htmlFor="p-name" error={errors.personName}>
              <input id="p-name" className="input" value={form.personName} onChange={set('personName')} maxLength={100} autoComplete="off" />
            </Field>
          </div>
          <Field label="Contact No" optional htmlFor="p-contact" error={errors.contactNo}>
            <input id="p-contact" type="tel" inputMode="tel" className="input" value={form.contactNo} onChange={set('contactNo')} maxLength={20} placeholder="+91 98765 43210" />
          </Field>

          <div>
            <span className="mb-1.5 block text-sm font-medium">Status</span>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Status">
              {[['pending', 'Pending'], ['paid', 'Paid']].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={form.status === value}
                  onClick={() => setForm((f) => ({ ...f, status: value }))}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-semibold ${
                    form.status === value
                      ? value === 'paid' ? 'border-green-700 bg-green-700 text-white' : 'border-velvet bg-velvet text-cream-light'
                      : 'border-velvet/15 text-velvet hover:bg-velvet/5'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <Field label="Payment Notes" optional htmlFor="p-notes">
            <textarea id="p-notes" rows={3} className="input resize-none" value={form.paymentNotes} onChange={set('paymentNotes')} maxLength={500} />
          </Field>
          <Field label="Total Amount (₹)" htmlFor="p-amount" error={errors.totalAmount}>
            <input id="p-amount" type="number" inputMode="decimal" min="0" step="any" className="input" value={form.totalAmount} onChange={set('totalAmount')} placeholder="0" />
          </Field>

          {serverError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">{serverError}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-velvet/10 px-6 py-4">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : editing ? 'Save changes' : 'Add entry'}
          </button>
        </div>
      </form>
    </div>
  );
}
