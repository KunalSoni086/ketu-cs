import { useCallback, useEffect, useState } from 'react';
import { IndianRupee, Loader2, Package, Receipt as ReceiptIcon, TrendingUp } from 'lucide-react';
import ReceiptModal from '../components/ReceiptModal.jsx';
import { dashboardApi, getErrorMessage } from '../services/api.js';
import { formatCurrency, formatDate, formatTime } from '../utils/currency.js';

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-velvet text-gold">
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <div className="text-sm text-ink/60">{label}</div>
        <div className="truncate font-display text-2xl font-bold text-velvet tabular-nums">{value}</div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await dashboardApi.stats());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <div className="flex justify-center py-24 text-velvet"><Loader2 className="animate-spin" size={30} /></div>;
  if (error) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <p className="text-sm text-red-800">{error}</p>
        <button className="btn-primary mt-4" onClick={load}>Try again</button>
      </div>
    );
  }

  const { today, recent, week, topItems } = data;
  const maxSales = Math.max(...week.map((d) => d.sales), 1);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IndianRupee} label="Today's Total Sales" value={formatCurrency(today.totalSales)} />
        <StatCard icon={ReceiptIcon} label="Today's Bills" value={today.billCount} />
        <StatCard icon={Package} label="Total Items Sold" value={today.itemsSold} />
        <StatCard icon={TrendingUp} label="Average Bill Value" value={formatCurrency(today.averageBill)} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-display text-lg font-semibold text-velvet">Sales, last 7 days</h2>
          <div className="mt-6 flex h-52 items-end gap-2 sm:gap-4">
            {week.map((d, i) => (
              <div key={d.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" title={`${formatDate(d.date)}: ${formatCurrency(d.sales)} from ${d.bills} bills`}>
                <span className="text-[11px] font-medium tabular-nums text-ink/60">{d.sales ? formatCurrency(d.sales) : ''}</span>
                <div
                  className={`w-full rounded-t-lg ${i === week.length - 1 ? 'bg-gold' : 'bg-velvet'}`}
                  style={{ height: `${Math.max((d.sales / maxSales) * 78, d.sales ? 3 : 1)}%`, opacity: d.sales ? 1 : 0.15 }}
                />
                <span className="text-xs text-ink/70">{d.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-lg font-semibold text-velvet">Today's sales summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink/60">Total sales</dt><dd className="font-semibold tabular-nums">{formatCurrency(today.totalSales)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink/60">Bills</dt><dd className="font-semibold tabular-nums">{today.billCount}</dd></div>
            <div className="flex justify-between"><dt className="text-ink/60">Items sold</dt><dd className="font-semibold tabular-nums">{today.itemsSold}</dd></div>
            <div className="flex justify-between"><dt className="text-ink/60">Average bill</dt><dd className="font-semibold tabular-nums">{formatCurrency(today.averageBill)}</dd></div>
          </dl>
          <h3 className="mb-2 mt-5 text-sm font-semibold">Best sellers today</h3>
          {topItems.length === 0 ? (
            <p className="text-sm text-ink/60">No sales yet today.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {topItems.map((t) => (
                <li key={t.name} className="flex justify-between gap-3">
                  <span className="truncate">{t.name}</span>
                  <span className="shrink-0 tabular-nums text-ink/70">× {t.quantity}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card overflow-hidden">
        <h2 className="px-5 pb-3 pt-5 font-display text-lg font-semibold text-velvet">Recent transactions</h2>
        {recent.length === 0 ? (
          <p className="px-5 pb-8 text-sm text-ink/60">No bills yet. Bills you make on the Menu / Billing page appear here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="border-y border-velvet/10 bg-cream text-left text-xs text-ink/60">
                  <th className="px-5 py-2.5 font-medium">Bill No</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 font-medium">Time</th>
                  <th className="px-3 py-2.5 text-center font-medium">Items</th>
                  <th className="px-5 py-2.5 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((b) => (
                  <tr key={b._id} onClick={() => setSelected(b)} className="cursor-pointer border-b border-velvet/5 hover:bg-gold/10">
                    <td className="px-5 py-3 font-semibold text-velvet">{b.billNumber}</td>
                    <td className="px-3 py-3">{formatDate(b.createdAt)}</td>
                    <td className="px-3 py-3">{formatTime(b.createdAt)}</td>
                    <td className="px-3 py-3 text-center tabular-nums">{b.itemCount}</td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatCurrency(b.grandTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && <ReceiptModal bill={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
