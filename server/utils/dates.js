const pad = (n) => String(n).padStart(2, '0');

// Day boundaries use the server's local time zone (set from APP_TZ in server.js).
function todayRange() {
  const n = new Date();
  return {
    start: new Date(n.getFullYear(), n.getMonth(), n.getDate()),
    end: new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1),
  };
}

function dayRange(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const start = new Date(y, m - 1, d);
  if (Number.isNaN(start.getTime()) || start.getMonth() !== m - 1) return null;
  return { start, end: new Date(y, m - 1, d + 1) };
}

const ymd = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

module.exports = { todayRange, dayRange, ymd };
