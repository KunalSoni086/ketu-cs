import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Boxes, IndianRupee, Loader2, Plus, ShoppingCart } from 'lucide-react';
import { getErrorMessage, inventoryApi } from '../services/api.js';
import { formatCurrency, formatDate, formatQuantity } from '../utils/currency.js';

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-velvet text-gold">
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <div className="text-sm text-ink/60">{label}</div>
        <div className="truncate font-display text-2xl font-bold text-velvet tabular-nums">{value}</div>
        {sub && <div className="text-xs text-ink/55">{sub}</div>}
      </div>
    </div>
  );
}

function RankList({ title, rows, empty }) {
  const max = Math.max(...rows.map((r) => r.spend), 1);
  return (
    <section className="card p-5">
      <h2 className="font-display text-lg font-semibold text-velvet">{title}</h2>
      <p className="text-xs text-ink/50">Last 30 days, by spend</p>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-ink/60">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((r) => (
            <li key={r.name}>
              <div className="flex justify-between gap-3 text-sm">
                <span className="truncate font-medium">{r.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">{formatCurrency(r.spend)}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-velvet/10">
                <div className="h-full rounded-full bg-gold" style={{ width: `${(r.spend / max) * 100}%` }} />
              </div>
              <div className="mt-0.5 text-xs text-ink/50">{r.purchases} {r.purchases === 1 ? 'purchase' : 'purchases'}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function InventoryDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await inventoryApi.dashboard());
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

  const { totals, months, topItems, topLocations, recent } = data;
  const maxSpend = Math.max(...months.map((m) => m.spend), 1);

  let change = null;
  if (totals.lastMonthSpend > 0) {
    const pct = ((totals.thisMonthSpend - totals.lastMonthSpend) / totals.lastMonthSpend) * 100;
    change = `${pct >= 0 ? '+' : ''}${pct.toFixed(0)}% vs last month`;
  } else if (totals.thisMonthSpend > 0) {
    change = 'Nothing spent last month';
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Link to="/inventory" className="btn-primary"><Plus size={16} /> Add purchase</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={IndianRupee} label="This month's spend" value={formatCurrency(totals.thisMonthSpend)} sub={change} />
        <StatCard icon={IndianRupee} label="Total spend (all time)" value={formatCurrency(totals.allTimeSpend)} sub={`${totals.allTimeEntries} ${totals.allTimeEntries === 1 ? 'entry' : 'entries'}`} />
        <StatCard icon={ShoppingCart} label="Purchases this month" value={totals.thisMonthEntries} />
        <StatCard icon={Boxes} label="Unique items" value={totals.uniqueItems} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 xl:col-span-2">
          <h2 className="font-display text-lg font-semibold text-velvet">Purchase spend, last 6 months</h2>
          <div className="mt-6 flex h-52 items-end gap-3 sm:gap-6">
            {months.map((m, i) => (
              <div key={m.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" title={`${m.label}: ${formatCurrency(m.spend)} from ${m.entries} entries`}>
                <span className="text-[11px] font-medium tabular-nums text-ink/60">{m.spend ? formatCurrency(m.spend) : ''}</span>
                <div
                  className={`w-full rounded-t-lg ${i === months.length - 1 ? 'bg-gold' : 'bg-velvet'}`}
                  style={{ height: `${Math.max((m.spend / maxSpend) * 78, m.spend ? 3 : 1)}%`, opacity: m.spend ? 1 : 0.15 }}
                />
                <span className="text-xs text-ink/70">{m.label}</span>
              </div>
            ))}
          </div>
        </section>

        <RankList title="Top items" rows={topItems} empty="No purchases in the last 30 days." />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <RankList title="Top purchase locations" rows={topLocations} empty="No locations recorded in the last 30 days." />

        <section className="card overflow-hidden xl:col-span-2">
          <h2 className="px-5 pb-3 pt-5 font-display text-lg font-semibold text-velvet">Recent purchases</h2>
          {recent.length === 0 ? (
            <p className="px-5 pb-8 text-sm text-ink/60">Nothing recorded yet. Add your first purchase from the Inventory page.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] text-sm">
                <thead>
                  <tr className="border-y border-velvet/10 bg-cream text-left text-xs text-ink/60">
                    <th className="px-5 py-2.5 font-medium">Item</th>
                    <th className="px-3 py-2.5 font-medium">
                      <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Date</span>
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">Qty</th>
                    <th className="px-3 py-2.5 font-medium">Location</th>
                    <th className="px-5 py-2.5 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r._id} className="border-b border-velvet/5">
                      <td className="px-5 py-3 font-semibold">{r.itemName}</td>
                      <td className="whitespace-nowrap px-3 py-3">{formatDate(r.purchaseDate)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatQuantity(r.quantity)}</td>
                      <td className="px-3 py-3 text-ink/70">{r.purchaseLocation || '—'}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatCurrency(r.totalCost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
