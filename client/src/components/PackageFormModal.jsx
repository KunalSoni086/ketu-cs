import { useEffect, useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage, packageApi } from '../services/api.js';
import { formatCurrency, toInputDate, todayInput } from '../utils/currency.js';

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

function addMonths(date, n) {
  const day = date.getDate();
  const t = new Date(date.getFullYear(), date.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(day, last));
  return t;
}

// Weekly = 7 days including the start day, Monthly = one calendar month.
export function suggestEndDate(startStr, plan) {
  if (!startStr) return '';
  const [y, m, d] = startStr.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  const end = plan === 'Weekly' ? new Date(y, m - 1, d + 6) : addMonths(start, 1);
  if (plan !== 'Weekly') end.setDate(end.getDate() - 1);
  return toInputDate(end);
}

export function calculate(form) {
  const price = Number(form.packagePrice) || 0;
  const value = Number(form.discountValue) || 0;
  const discount = round2(form.discountType === 'Percentage' ? (price * value) / 100 : value);
  const finalPrice = round2(price - discount);
  const paid = Number(form.paidAmount) || 0;
  const pending = round2(finalPrice - paid);
  const status = pending <= 0 ? 'Paid' : paid <= 0 ? 'Pending' : 'Partial';
  return { price, value, discount, finalPrice, paid, pending, status };
}

function Field({ label, error, htmlFor, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}

function Segmented({ label, value, options, onChange }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={`rounded-xl border px-3 py-2.5 text-sm font-semibold ${
              value === o ? 'border-velvet bg-velvet text-cream-light' : 'border-velvet/15 text-velvet hover:bg-velvet/5'
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <fieldset className="space-y-4">
      <legend className="mb-1 font-display text-base font-semibold text-velvet">{title}</legend>
      {children}
    </fieldset>
  );
}

const STATUS_STYLE = {
  Paid: 'bg-green-100 text-green-800',
  Partial: 'bg-gold/30 text-velvet-deep',
  Pending: 'bg-red-100 text-red-800',
};

export default function PackageFormModal({ entry, onClose, onSaved }) {
  const { user } = useAuth();
  const editing = Boolean(entry);

  const [form, setForm] = useState(() => {
    if (entry) {
      return {
        customerName: entry.customerName,
        packageTiming: entry.packageTiming,
        packageItems: entry.packageItems,
        planType: entry.planType,
        packagePrice: String(entry.packagePrice),
        discountType: entry.discountType,
        discountValue: entry.discountValue ? String(entry.discountValue) : '',
        startDate: toInputDate(entry.startDate),
        endDate: toInputDate(entry.endDate),
        notes: entry.notes || '',
        paymentMode: entry.paymentMode,
        paidAmount: entry.paidAmount ? String(entry.paidAmount) : '',
      };
    }
    const start = todayInput();
    return {
      customerName: '',
      packageTiming: 'Morning',
      packageItems: '',
      planType: 'Monthly',
      packagePrice: '',
      discountType: 'Fixed',
      discountValue: '',
      startDate: start,
      endDate: suggestEndDate(start, 'Monthly'),
      notes: '',
      paymentMode: 'Cash',
      paidAmount: '',
    };
  });
  const [endTouched, setEndTouched] = useState(editing);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState('');

  const calc = useMemo(() => calculate(form), [form]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saving, onClose]);

  const clearError = (key) => errors[key] && setErrors((x) => ({ ...x, [key]: undefined }));

  const set = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    clearError(key);
  };

  // Changing start date or plan re-suggests the end date until the user edits the end date by hand.
  const setStart = (e) => {
    const startDate = e.target.value;
    setForm((f) => ({ ...f, startDate, endDate: endTouched ? f.endDate : suggestEndDate(startDate, f.planType) }));
    clearError('startDate');
  };
  const setPlan = (planType) => {
    setForm((f) => ({ ...f, planType, endDate: endTouched ? f.endDate : suggestEndDate(f.startDate, planType) }));
  };
  const setEnd = (e) => {
    setEndTouched(true);
    setForm((f) => ({ ...f, endDate: e.target.value }));
    clearError('endDate');
  };

  const validate = () => {
    const e = {};
    if (!form.customerName.trim()) e.customerName = 'Enter the customer name.';
    if (!form.packageItems.trim()) e.packageItems = 'Enter the package items.';
    if (!(calc.price > 0)) e.packagePrice = 'Package price must be greater than 0.';
    if (form.discountValue !== '' && !(Number(form.discountValue) >= 0)) e.discountValue = 'Discount must be 0 or more.';
    else if (form.discountType === 'Percentage' && calc.value > 100) e.discountValue = 'Percentage cannot be more than 100.';
    else if (calc.discount > calc.price) e.discountValue = 'Discount cannot be more than the package price.';
    if (!form.startDate) e.startDate = 'Choose the start date.';
    if (!form.endDate) e.endDate = 'Choose the end date.';
    else if (form.startDate && form.endDate < form.startDate) e.endDate = 'End date cannot be before the start date.';
    if (form.paidAmount !== '' && !(Number(form.paidAmount) >= 0)) e.paidAmount = 'Paid amount must be 0 or more.';
    else if (calc.paid > calc.finalPrice) e.paidAmount = 'Paid amount cannot be more than the final price.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);
    setServerError('');
    const payload = {
      customerName: form.customerName.trim(),
      packageTiming: form.packageTiming,
      packageItems: form.packageItems.trim(),
      planType: form.planType,
      packagePrice: Number(form.packagePrice),
      discountType: form.discountType,
      discountValue: Number(form.discountValue) || 0,
      startDate: form.startDate,
      endDate: form.endDate,
      notes: form.notes.trim(),
      paymentMode: form.paymentMode,
      paidAmount: Number(form.paidAmount) || 0,
    };
    try {
      const d = editing ? await packageApi.update(entry._id, payload) : await packageApi.create(payload);
      onSaved(d.entry, editing);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-end justify-center bg-velvet-deep/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={editing ? 'Edit package customer' : 'Add package customer'}>
      <form onSubmit={submit} noValidate className="flex max-h-[94vh] w-full max-w-2xl animate-slideUp flex-col rounded-t-3xl bg-cream-light shadow-lift sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-velvet/10 px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-velvet">{editing ? 'Edit package customer' : 'Add package customer'}</h2>
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg p-1.5 hover:bg-velvet/5 disabled:opacity-40" aria-label="Close"><X size={20} /></button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <Section title="Customer & package">
            <Field label="Customer Name" htmlFor="pk-name" error={errors.customerName}>
              <input id="pk-name" className="input" value={form.customerName} onChange={set('customerName')} maxLength={100} autoComplete="off" autoFocus />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Segmented label="Package Timing" value={form.packageTiming} options={['Morning', 'Evening']} onChange={(v) => setForm((f) => ({ ...f, packageTiming: v }))} />
              <Segmented label="Package Plan" value={form.planType} options={['Weekly', 'Monthly']} onChange={setPlan} />
            </div>
            <Field label="Package Items" htmlFor="pk-items" error={errors.packageItems}>
              <textarea id="pk-items" rows={3} className="input resize-none" value={form.packageItems} onChange={set('packageItems')} maxLength={1000} placeholder="e.g. Egg Rice Bowl + Green Tea" />
            </Field>
          </Section>

          <Section title="Pricing information">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Package Price (₹)" htmlFor="pk-price" error={errors.packagePrice}>
                <input id="pk-price" type="number" inputMode="decimal" min="0" step="any" className="input" value={form.packagePrice} onChange={set('packagePrice')} placeholder="0" />
              </Field>
              <Segmented label="Discount Type" value={form.discountType} options={['Fixed', 'Percentage']} onChange={(v) => setForm((f) => ({ ...f, discountType: v }))} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={form.discountType === 'Percentage' ? 'Discount (%)' : 'Discount (₹)'} htmlFor="pk-discount" error={errors.discountValue}>
                <input id="pk-discount" type="number" inputMode="decimal" min="0" step="any" className="input" value={form.discountValue} onChange={set('discountValue')} placeholder="0" />
              </Field>
              <div>
                <span className="mb-1.5 block text-sm font-medium">Discount Value (calculated)</span>
                <div className="flex h-[42px] items-center rounded-xl bg-gold/15 px-3.5 text-sm font-semibold tabular-nums" aria-live="polite">{formatCurrency(calc.discount)}</div>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-velvet px-4 py-3 text-cream-light">
              <span className="text-sm">Final price after discount</span>
              <span className="font-display text-xl font-bold tabular-nums">{formatCurrency(calc.finalPrice)}</span>
            </div>
          </Section>

          <Section title="Duration">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start Date" htmlFor="pk-start" error={errors.startDate}>
                <input id="pk-start" type="date" className="input" value={form.startDate} onChange={setStart} />
              </Field>
              <Field label="End Date" htmlFor="pk-end" error={errors.endDate}>
                <input id="pk-end" type="date" min={form.startDate || undefined} className="input" value={form.endDate} onChange={setEnd} />
              </Field>
            </div>
            <Field label="Note" htmlFor="pk-notes">
              <textarea id="pk-notes" rows={2} className="input resize-none" value={form.notes} onChange={set('notes')} maxLength={1000} />
            </Field>
          </Section>

          <Section title="Payment details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Segmented label="Payment Mode" value={form.paymentMode} options={['Cash', 'UPI']} onChange={(v) => setForm((f) => ({ ...f, paymentMode: v }))} />
              <Field label="Paid Amount (₹)" htmlFor="pk-paid" error={errors.paidAmount}>
                <input id="pk-paid" type="number" inputMode="decimal" min="0" step="any" className="input" value={form.paidAmount} onChange={set('paidAmount')} placeholder="0" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-sm font-medium">Pending Amount (calculated)</span>
                <div className="flex h-[42px] items-center rounded-xl bg-gold/15 px-3.5 text-sm font-semibold tabular-nums" aria-live="polite">{formatCurrency(Math.max(calc.pending, 0))}</div>
              </div>
              <div>
                <span className="mb-1.5 block text-sm font-medium">Payment Status (automatic)</span>
                <div className="flex h-[42px] items-center">
                  <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${STATUS_STYLE[calc.status]}`}>{calc.status}</span>
                </div>
              </div>
            </div>
          </Section>

          <p className="rounded-xl bg-cream px-3 py-2 text-xs text-ink/60">
            {editing
              ? <>Added by <b>{entry.createdBy?.name || 'unknown'}</b>. Saving will record <b>{user?.name}</b> as the person who updated it.</>
              : <>This record will be saved as added by <b>{user?.name}</b>.</>}
          </p>

          {serverError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800 ring-1 ring-red-200">{serverError}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-velvet/10 px-6 py-4">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : editing ? 'Save changes' : 'Add package customer'}
          </button>
        </div>
      </form>
    </div>
  );
}
