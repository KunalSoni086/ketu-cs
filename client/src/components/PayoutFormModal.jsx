import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { getErrorMessage, payoutApi } from '../services/api.js';
import { toInputDate, todayInput } from '../utils/currency.js';

export const PAYMENT_TYPES = ['Staff Advance', 'Staff Salary', 'Owner Withdrawal', 'Petty Cash', 'Other Payment'];
export const PAYMENT_MODES = ['Cash', 'UPI'];

function Field({ label, required, error, htmlFor, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label} {required && <span className="text-red-600" aria-hidden="true">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}

export default function PayoutFormModal({ entry, onClose, onSaved }) {
  const editing = Boolean(entry);
  const [form, setForm] = useState(() => ({
    paymentDate: entry ? toInputDate(entry.paymentDate) : todayInput(),
    paymentType: entry?.paymentType || '',
    receiverDesignation: entry?.receiverDesignation || '',
    receiverName: entry?.receiverName || '',
    amount: entry ? String(entry.amount) : '',
    paymentMode: entry?.paymentMode || 'Cash',
    purpose: entry?.purpose || '',
  }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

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
    if (!form.paymentDate) e.paymentDate = 'Choose the payment date.';
    else if (form.paymentDate > todayInput()) e.paymentDate = 'Date cannot be in the future.';
    if (!form.paymentType) e.paymentType = 'Choose the payment type.';
    if (!form.receiverName.trim()) e.receiverName = 'Enter the receiver name.';
    if (!(Number(form.amount) > 0)) e.amount = 'Amount must be greater than 0.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    setServerError('');
    const payload = {
      paymentDate: form.paymentDate,
      paymentType: form.paymentType,
      receiverDesignation: form.receiverDesignation.trim(),
      receiverName: form.receiverName.trim(),
      amount: Number(form.amount),
      paymentMode: form.paymentMode,
      purpose: form.purpose.trim(),
    };
    try {
      const d = editing ? await payoutApi.update(entry._id, payload) : await payoutApi.create(payload);
      onSaved(d.entry, editing);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-velvet-deep/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={editing ? 'Edit payout' : 'Add payout'}>
      <form onSubmit={submit} noValidate className="flex max-h-[94vh] w-full max-w-lg animate-slideUp flex-col rounded-t-3xl bg-cream-light shadow-lift sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-velvet/10 px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-velvet">{editing ? 'Edit payout' : 'Add payout'}</h2>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg p-1.5 hover:bg-velvet/5 disabled:opacity-40" aria-label="Close"><X size={20} /></button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Payment Date" required htmlFor="po-date" error={errors.paymentDate}>
              <input id="po-date" type="date" max={todayInput()} className="input" value={form.paymentDate} onChange={set('paymentDate')} />
            </Field>
            <Field label="Payment Type" required htmlFor="po-type" error={errors.paymentType}>
              <select id="po-type" className="input" value={form.paymentType} onChange={set('paymentType')}>
                <option value="">Select type</option>
                {PAYMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Receiver Designation" htmlFor="po-designation">
              <input id="po-designation" className="input" value={form.receiverDesignation} onChange={set('receiverDesignation')} maxLength={80} placeholder="e.g. Cook, Owner" />
            </Field>
            <Field label="Receiver Name" required htmlFor="po-name" error={errors.receiverName}>
              <input id="po-name" className="input" value={form.receiverName} onChange={set('receiverName')} maxLength={100} autoComplete="off" />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount (₹)" required htmlFor="po-amount" error={errors.amount}>
              <input id="po-amount" type="number" inputMode="decimal" min="0" step="any" className="input" value={form.amount} onChange={set('amount')} placeholder="0" />
            </Field>
            <div>
              <span className="mb-1.5 block text-sm font-medium">Payment Mode <span className="text-red-600" aria-hidden="true">*</span></span>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment mode">
                {PAYMENT_MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={form.paymentMode === m}
                    onClick={() => setForm((f) => ({ ...f, paymentMode: m }))}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
                      form.paymentMode === m ? 'border-velvet bg-velvet text-cream-light' : 'border-velvet/15 text-velvet hover:bg-velvet/5'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Field label="Purpose / Description" htmlFor="po-purpose">
            <textarea id="po-purpose" rows={3} className="input resize-none" value={form.purpose} onChange={set('purpose')} maxLength={500} />
          </Field>

          {serverError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">{serverError}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-velvet/10 px-6 py-4">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : editing ? 'Save changes' : 'Add payout'}
          </button>
        </div>
      </form>
    </div>
  );
}
