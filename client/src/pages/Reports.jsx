import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Loader2, Search } from 'lucide-react';
import { getErrorMessage, reportApi } from '../services/api.js';
import { formatCurrency, formatDate } from '../utils/currency.js';

const PERIODS = [
  ['today', 'Today'],
  ['month', 'This month'],
  ['overall', 'Overall'],
];

const COLUMNS = [
  { key: 'name', label: 'Item', align: 'left' },
  { key: 'category', label: 'Category', align: 'left' },
  { key: 'timesBilled', label: 'Times billed', align: 'right' },
  { key: 'quantitySold', label: 'Qty sold', align: 'right' },
  { key: 'revenue', label: 'Revenue', align: 'right' },
];

function periodLabel(period) {
  if (period === 'today') return formatDate(new Date());
  if (period === 'month') return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  return 'All time';
}

const csvCell = (v) => `"${String(v).replace(/"/g, '""')}"`;

function downloadCsv(rows, period) {
  const header = ['Item', 'Category', 'Times billed', 'Qty sold', 'Revenue (INR)'];
  const lines = [header, ...rows.map((r) => [r.name, r.category, r.timesBilled, r.quantitySold, r.revenue])];
  const csv = `\uFEFF${lines.map((l) => l.map(csvCell).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `item-sales-${period}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function Reports() {
  const [period, setPeriod] = useState('today');
  const [includeUnsold, setIncludeUnsold] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState({ key: 'quantitySold', dir: 'desc' });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    reportApi
      .items({ period, includeUnsold: includeUnsold ? 'true' : undefined })
      .then((d) => active && setData(d))
      .catch((err) => active && setError(getErrorMessage(err)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [period, includeUnsold, reloadKey]);

  const categories = useMemo(() => [...new Set((data?.items || []).map((i) => i.category))].sort(), [data]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (data?.items || []).filter((i) => (!category || i.category === category) && (!q || i.name.toLowerCase().includes(q)));
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      const x = a[sort.key];
      const y = b[sort.key];
      const cmp = typeof x === 'string' ? x.localeCompare(y) : x - y;
      return cmp * dir || a.name.localeCompare(b.name);
    });
  }, [data, search, category, sort]);

  const toggleSort = (key) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' || key === 'category' ? 'asc' : 'desc' }));

  const maxQty = Math.max(...rows.map((r) => r.quantitySold), 1);
  const t = data?.totals;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold text-velvet">Item sales report</h2>
          <p className="text-sm text-ink/60">How many times each menu item was billed and how much of it was sold. {periodLabel(period)}.</p>
        </div>
        <button className="btn-ghost" onClick={() => downloadCsv(rows, period)} disabled={rows.length === 0}>
          <Download size={16} /> Download CSV
        </button>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex gap-2" role="tablist" aria-label="Report period">
          {PERIODS.map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={period === value}
              onClick={() => setPeriod(value)}
              className={`rounded-full px-5 py-2 text-sm font-semibold ${
                period === value ? 'bg-velvet text-cream-light shadow-soft' : 'bg-cream text-velvet ring-1 ring-velvet/15 hover:bg-velvet/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[#542536]" checked={includeUnsold} onChange={(e) => setIncludeUnsold(e.target.checked)} />
          Include items with no sales
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Bills', t ? t.billCount : '—'],
          ['Items sold (qty)', t ? t.itemsSold : '—'],
          ['Revenue', t ? formatCurrency(t.revenue) : '—'],
          ['Different items sold', t ? t.distinctItems : '—'],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <div className="text-sm text-ink/60">{label}</div>
            <div className="font-display text-2xl font-bold text-velvet tabular-nums">{value}</div>
          </div>
        ))}
      </div>

      <div className="card space-y-3 p-4">
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
          <input className="input pl-10" placeholder="Search item" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search items" />
        </div>
        {categories.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {['', ...categories].map((c) => (
              <button
                key={c || 'all'}
                onClick={() => setCategory(c)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${
                  category === c ? 'bg-velvet text-cream-light' : 'bg-cream text-velvet ring-1 ring-velvet/15 hover:bg-velvet/5'
                }`}
              >
                {c || 'All categories'}
              </button>
            ))}
          </div>
        )}
      </div>

      <section className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-20 text-velvet"><Loader2 className="animate-spin" size={28} /></div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-sm text-red-800">{error}</p>
            <button className="btn-primary mt-4" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
          </div>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-ink/60">
            {data && data.items.length === 0
              ? `No items were billed ${period === 'today' ? 'today' : period === 'month' ? 'this month' : 'yet'}.`
              : 'No items match your search.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <thead>
                <tr className="border-b border-velvet/10 bg-cream text-xs text-ink/60">
                  <th className="w-12 px-5 py-3 text-left font-medium">#</th>
                  {COLUMNS.map((c) => (
                    <th key={c.key} className={`px-3 py-3 font-medium ${c.align === 'right' ? 'text-right' : 'text-left'}`} aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button onClick={() => toggleSort(c.key)} className="inline-flex items-center gap-1 hover:text-velvet">
                        {c.label}
                        {sort.key === c.key ? (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={12} className="opacity-40" />}
                      </button>
                    </th>
                  ))}
                  <th className="w-40 px-5 py-3" aria-hidden="true" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={String(r.itemId)} className={`border-b border-velvet/5 hover:bg-gold/10 ${r.quantitySold === 0 ? 'text-ink/50' : ''}`}>
                    <td className="px-5 py-3 tabular-nums text-ink/50">{i + 1}</td>
                    <td className="px-3 py-3 font-semibold">{r.name}</td>
                    <td className="px-3 py-3">{r.category}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{r.timesBilled}</td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{r.quantitySold}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{formatCurrency(r.revenue)}</td>
                    <td className="px-5 py-3">
                      <div className="h-2 overflow-hidden rounded-full bg-velvet/10">
                        <div className="h-full rounded-full bg-gold" style={{ width: `${(r.quantitySold / maxQty) * 100}%` }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && rows.length > 0 && (
          <div className="border-t border-velvet/10 px-5 py-3 text-xs text-ink/60">
            Showing {rows.length} {rows.length === 1 ? 'item' : 'items'}. “Times billed” counts the bills an item appeared in, “Qty sold” adds up every unit.
          </div>
        )}
      </section>
    </div>
  );
}
