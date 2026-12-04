const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatCurrency = (n) => inr.format(Number(n) || 0);

const pad = (n) => String(n).padStart(2, '0');

// DD-MM-YYYY
export function formatDate(value) {
  const d = new Date(value);
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

// HH:MM AM/PM
export function formatTime(value) {
  const d = new Date(value);
  const h = d.getHours();
  return `${pad(h % 12 || 12)}:${pad(d.getMinutes())} ${h >= 12 ? 'PM' : 'AM'}`;
}

// YYYY-MM-DD in the browser's local time, for <input type="date">
export function toInputDate(value = new Date()) {
  const d = new Date(value);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const todayInput = () => toInputDate(new Date());

export const formatQuantity = (n) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 3 });
