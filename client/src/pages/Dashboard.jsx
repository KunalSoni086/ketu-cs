// import { useCallback, useEffect, useState } from 'react';
// import { IndianRupee, Loader2, Package, Receipt as ReceiptIcon, TrendingUp } from 'lucide-react';
// import ReceiptModal from '../components/ReceiptModal.jsx';
// import { dashboardApi, getErrorMessage } from '../services/api.js';
// import { formatCurrency, formatDate, formatTime } from '../utils/currency.js';

// function StatCard({ icon: Icon, label, value }) {
//   return (
//     <div className="card flex items-center gap-4 p-5">
//       <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-velvet text-gold">
//         <Icon size={22} />
//       </div>
//       <div className="min-w-0">
//         <div className="text-sm text-ink/60">{label}</div>
//         <div className="truncate font-display text-2xl font-bold text-velvet tabular-nums">{value}</div>
//       </div>
//     </div>
//   );
// }

// export default function Dashboard() {
//   const [data, setData] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState('');
//   const [selected, setSelected] = useState(null);

//   const load = useCallback(async () => {
//     setLoading(true);
//     setError('');
//     try {
//       setData(await dashboardApi.stats());
//     } catch (err) {
//       setError(getErrorMessage(err));
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     load();
//   }, [load]);

//   if (loading) return <div className="flex justify-center py-24 text-velvet"><Loader2 className="animate-spin" size={30} /></div>;
//   if (error) {
//     return (
//       <div className="card mx-auto max-w-md p-8 text-center">
//         <p className="text-sm text-red-800">{error}</p>
//         <button className="btn-primary mt-4" onClick={load}>Try again</button>
//       </div>
//     );
//   }

//   const { today, recent, week, topItems } = data;
//   const maxSales = Math.max(...week.map((d) => d.sales), 1);

//   return (
//     <div className="space-y-6">
//       <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
//         <StatCard icon={IndianRupee} label="Today's Total Sales" value={formatCurrency(today.totalSales)} />
//         <StatCard icon={ReceiptIcon} label="Today's Bills" value={today.billCount} />
//         <StatCard icon={Package} label="Total Items Sold" value={today.itemsSold} />
//         <StatCard icon={TrendingUp} label="Average Bill Value" value={formatCurrency(today.averageBill)} />
//       </div>

//       <div className="grid gap-6 xl:grid-cols-3">
//         <section className="card p-5 xl:col-span-2">
//           <h2 className="font-display text-lg font-semibold text-velvet">Sales, last 7 days</h2>
//           <div className="mt-6 flex h-52 items-end gap-2 sm:gap-4">
//             {week.map((d, i) => (
//               <div key={d.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" title={`${formatDate(d.date)}: ${formatCurrency(d.sales)} from ${d.bills} bills`}>
//                 <span className="text-[11px] font-medium tabular-nums text-ink/60">{d.sales ? formatCurrency(d.sales) : ''}</span>
//                 <div
//                   className={`w-full rounded-t-lg ${i === week.length - 1 ? 'bg-gold' : 'bg-velvet'}`}
//                   style={{ height: `${Math.max((d.sales / maxSales) * 78, d.sales ? 3 : 1)}%`, opacity: d.sales ? 1 : 0.15 }}
//                 />
//                 <span className="text-xs text-ink/70">{d.label}</span>
//               </div>
//             ))}
//           </div>
//         </section>

//         <section className="card p-5">
//           <h2 className="font-display text-lg font-semibold text-velvet">Today's sales summary</h2>
//           <dl className="mt-4 space-y-2 text-sm">
//             <div className="flex justify-between"><dt className="text-ink/60">Total sales</dt><dd className="font-semibold tabular-nums">{formatCurrency(today.totalSales)}</dd></div>
//             <div className="flex justify-between"><dt className="text-ink/60">Bills</dt><dd className="font-semibold tabular-nums">{today.billCount}</dd></div>
//             <div className="flex justify-between"><dt className="text-ink/60">Items sold</dt><dd className="font-semibold tabular-nums">{today.itemsSold}</dd></div>
//             <div className="flex justify-between"><dt className="text-ink/60">Average bill</dt><dd className="font-semibold tabular-nums">{formatCurrency(today.averageBill)}</dd></div>
//           </dl>
//           <h3 className="mb-2 mt-5 text-sm font-semibold">Best sellers today</h3>
//           {topItems.length === 0 ? (
//             <p className="text-sm text-ink/60">No sales yet today.</p>
//           ) : (
//             <ul className="space-y-1.5 text-sm">
//               {topItems.map((t) => (
//                 <li key={t.name} className="flex justify-between gap-3">
//                   <span className="truncate">{t.name}</span>
//                   <span className="shrink-0 tabular-nums text-ink/70">× {t.quantity}</span>
//                 </li>
//               ))}
//             </ul>
//           )}
//         </section>
//       </div>

//       <section className="card overflow-hidden">
//         <h2 className="px-5 pb-3 pt-5 font-display text-lg font-semibold text-velvet">Recent transactions</h2>
//         {recent.length === 0 ? (
//           <p className="px-5 pb-8 text-sm text-ink/60">No bills yet. Bills you make on the Menu / Billing page appear here.</p>
//         ) : (
//           <div className="overflow-x-auto">
//             <table className="w-full min-w-[34rem] text-sm">
//               <thead>
//                 <tr className="border-y border-velvet/10 bg-cream text-left text-xs text-ink/60">
//                   <th className="px-5 py-2.5 font-medium">Bill No</th>
//                   <th className="px-3 py-2.5 font-medium">Date</th>
//                   <th className="px-3 py-2.5 font-medium">Time</th>
//                   <th className="px-3 py-2.5 text-center font-medium">Items</th>
//                   <th className="px-5 py-2.5 text-right font-medium">Total</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {recent.map((b) => (
//                   <tr key={b._id} onClick={() => setSelected(b)} className="cursor-pointer border-b border-velvet/5 hover:bg-gold/10">
//                     <td className="px-5 py-3 font-semibold text-velvet">{b.billNumber}</td>
//                     <td className="px-3 py-3">{formatDate(b.createdAt)}</td>
//                     <td className="px-3 py-3">{formatTime(b.createdAt)}</td>
//                     <td className="px-3 py-3 text-center tabular-nums">{b.itemCount}</td>
//                     <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatCurrency(b.grandTotal)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </section>

//       {selected && <ReceiptModal bill={selected} onClose={() => setSelected(null)} />}
//     </div>
//   );
// }




























import { useCallback, useEffect, useState } from 'react';
import {
  IndianRupee,
  Loader2,
  Package,
  Receipt as ReceiptIcon,
  TrendingUp,
  CalendarDays,
  Wallet,
  BarChart3
} from 'lucide-react';

import ReceiptModal from '../components/ReceiptModal.jsx';
import { dashboardApi, getErrorMessage } from '../services/api.js';
import {
  formatCurrency,
  formatDate,
  formatTime
} from '../utils/currency.js';

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-velvet text-gold">
        <Icon size={22} />
      </div>

      <div className="min-w-0">
        <div className="text-sm text-ink/60">{label}</div>
        <div className="truncate font-display text-2xl font-bold text-velvet tabular-nums">
          {value}
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('');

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

  if (loading) {
    return (
      <div className="flex justify-center py-24 text-velvet">
        <Loader2 className="animate-spin" size={30} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <p className="text-sm text-red-800">{error}</p>
        <button className="btn-primary mt-4" onClick={load}>
          Try again
        </button>
      </div>
    );
  }

  const {
    today,
    recent,
    week,
    topItems,
    monthly = []
  } = data;

  const maxSales = Math.max(
    ...week.map((d) => d.sales),
    1
  );

  // Select the latest month having actual sales.
  // If the previously selected month is no longer available,
  // automatically fall back to the latest available month.
  const activeMonth = monthly.some(
    (m) => m.month === selectedMonth
  )
    ? selectedMonth
    : monthly.length > 0
      ? monthly[monthly.length - 1].month
      : '';

  const monthData = monthly.find(
    (m) => m.month === activeMonth
  );

  const averageMonthlyBill =
    monthData?.bills > 0
      ? monthData.sales / monthData.bills
      : 0;

  const highestMonth = monthly.reduce(
    (highest, month) =>
      month.sales > (highest?.sales ?? 0)
        ? month
        : highest,
    null
  );

  const maxMonthlySales = Math.max(
    ...monthly.map((m) => m.sales),
    1
  );

  return (
    <div className="space-y-6">

      {/* TODAY'S STATISTICS */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={IndianRupee}
          label="Today's Total Sales"
          value={formatCurrency(today.totalSales)}
        />

        <StatCard
          icon={ReceiptIcon}
          label="Today's Bills"
          value={today.billCount}
        />

        <StatCard
          icon={Package}
          label="Total Items Sold"
          value={today.itemsSold}
        />

        <StatCard
          icon={TrendingUp}
          label="Average Bill Value"
          value={formatCurrency(today.averageBill)}
        />
      </div>

      {/* WEEKLY SALES AND TODAY SUMMARY */}
      <div className="grid gap-6 xl:grid-cols-3">

        <section className="card p-5 xl:col-span-2">
          <h2 className="font-display text-lg font-semibold text-velvet">
            Sales, last 7 days
          </h2>

          <div className="mt-6 flex h-52 items-end gap-2 sm:gap-4">
            {week.map((d, i) => (
              <div
                key={d.date}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                title={`${formatDate(d.date)}: ${formatCurrency(d.sales)} from ${d.bills} bills`}
              >
                <span className="text-[11px] font-medium tabular-nums text-ink/60">
                  {d.sales ? formatCurrency(d.sales) : ''}
                </span>

                <div
                  className={`w-full rounded-t-lg ${
                    i === week.length - 1
                      ? 'bg-gold'
                      : 'bg-velvet'
                  }`}
                  style={{
                    height: `${Math.max(
                      (d.sales / maxSales) * 78,
                      d.sales ? 3 : 1
                    )}%`,
                    opacity: d.sales ? 1 : 0.15
                  }}
                />

                <span className="text-xs text-ink/70">
                  {d.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-lg font-semibold text-velvet">
            Today's sales summary
          </h2>

          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink/60">Total sales</dt>
              <dd className="font-semibold tabular-nums">
                {formatCurrency(today.totalSales)}
              </dd>
            </div>

            <div className="flex justify-between">
              <dt className="text-ink/60">Bills</dt>
              <dd className="font-semibold tabular-nums">
                {today.billCount}
              </dd>
            </div>

            <div className="flex justify-between">
              <dt className="text-ink/60">Items sold</dt>
              <dd className="font-semibold tabular-nums">
                {today.itemsSold}
              </dd>
            </div>

            <div className="flex justify-between">
              <dt className="text-ink/60">Average bill</dt>
              <dd className="font-semibold tabular-nums">
                {formatCurrency(today.averageBill)}
              </dd>
            </div>
          </dl>

          <h3 className="mb-2 mt-5 text-sm font-semibold">
            Best sellers today
          </h3>

          {topItems.length === 0 ? (
            <p className="text-sm text-ink/60">
              No sales yet today.
            </p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {topItems.map((t) => (
                <li
                  key={t.name}
                  className="flex justify-between gap-3"
                >
                  <span className="truncate">{t.name}</span>
                  <span className="shrink-0 tabular-nums text-ink/70">
                    × {t.quantity}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* MONTHLY SALES */}
      <section className="card p-5">

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 size={21} className="text-velvet" />

              <h2 className="font-display text-lg font-semibold text-velvet">
                Month-wise Sales
              </h2>
            </div>

            <p className="mt-1 text-sm text-ink/60">
              Monthly revenue from the beginning of your sales history.
            </p>
          </div>

          {/* MONTH SELECTOR - ONLY WHEN SALES EXIST */}
          {monthly.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-velvet/10 bg-cream px-3 py-2">
              <CalendarDays size={17} className="text-velvet" />

              <select
                value={activeMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-sm font-semibold text-velvet outline-none"
              >
                {monthly.map((m) => (
                  <option key={m.month} value={m.month}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {monthly.length === 0 ? (
          <div className="py-12 text-center">
            <BarChart3
              size={38}
              className="mx-auto text-ink/20"
            />

            <p className="mt-3 font-semibold text-velvet">
              No monthly sales available
            </p>

            <p className="mt-1 text-sm text-ink/60">
              Your monthly sales report will appear here once you generate your first bill.
            </p>
          </div>
        ) : (
          <>
            {/* MONTHLY STAT CARDS */}
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

              <div className="rounded-xl bg-velvet p-4 text-cream">
                <div className="flex items-center gap-2 text-sm text-cream/70">
                  <IndianRupee size={16} />
                  Monthly Revenue
                </div>

                <p className="mt-2 font-display text-2xl font-bold tabular-nums text-gold">
                  {formatCurrency(monthData.sales)}
                </p>

                <p className="mt-1 text-xs text-cream/60">
                  {monthData.label}
                </p>
              </div>

              <div className="rounded-xl bg-cream p-4">
                <div className="flex items-center gap-2 text-sm text-ink/60">
                  <ReceiptIcon size={16} />
                  Total Bills
                </div>

                <p className="mt-2 font-display text-2xl font-bold text-velvet">
                  {monthData.bills}
                </p>

                <p className="mt-1 text-xs text-ink/50">
                  Bills generated
                </p>
              </div>

              <div className="rounded-xl bg-cream p-4">
                <div className="flex items-center gap-2 text-sm text-ink/60">
                  <Wallet size={16} />
                  Average Bill
                </div>

                <p className="mt-2 font-display text-2xl font-bold text-velvet">
                  {formatCurrency(averageMonthlyBill)}
                </p>

                <p className="mt-1 text-xs text-ink/50">
                  Revenue per bill
                </p>
              </div>

              <div className="rounded-xl bg-cream p-4">
                <div className="flex items-center gap-2 text-sm text-ink/60">
                  <TrendingUp size={16} />
                  Highest Sales Month
                </div>

                <p className="mt-2 font-display text-xl font-bold text-velvet">
                  {highestMonth?.label || 'No data'}
                </p>

                <p className="mt-1 text-xs text-ink/50">
                  {formatCurrency(highestMonth?.sales || 0)}
                </p>
              </div>
            </div>

            {/* MONTHLY BAR CHART */}
            <div className="mt-8">
              <h3 className="mb-5 text-sm font-semibold text-velvet">
                Monthly revenue comparison
              </h3>

              <div className="flex h-64 items-end gap-2 overflow-x-auto pb-2 sm:gap-4">
                {monthly.map((m) => {
                  const isActive = m.month === activeMonth;

                  return (
                    <button
                      key={m.month}
                      type="button"
                      onClick={() => setSelectedMonth(m.month)}
                      className="group flex h-full min-w-[54px] flex-1 flex-col items-center justify-end gap-2 rounded-lg outline-none"
                      title={`${m.label}: ${formatCurrency(m.sales)} | ${m.bills} bills`}
                    >
                      <span className="whitespace-nowrap text-[10px] font-medium text-ink/60">
                        {formatCurrency(m.sales)}
                      </span>

                      <div
                        className={`w-full max-w-16 rounded-t-lg transition-all duration-300 group-hover:opacity-80 ${
                          isActive ? 'bg-gold' : 'bg-velvet'
                        }`}
                        style={{
                          height: `${Math.max(
                            (m.sales / maxMonthlySales) * 75,
                            4
                          )}%`
                        }}
                      />

                      <span
                        className={`whitespace-nowrap text-[11px] ${
                          isActive
                            ? 'font-bold text-velvet'
                            : 'text-ink/60'
                        }`}
                      >
                        {m.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* MONTHLY DETAILS TABLE */}
            <div className="mt-8">
              <h3 className="mb-3 text-sm font-semibold text-velvet">
                Monthly sales report
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[32rem] text-sm">
                  <thead>
                    <tr className="border-y border-velvet/10 bg-cream text-left text-xs text-ink/60">
                      <th className="px-4 py-3 font-medium">Month</th>
                      <th className="px-4 py-3 text-center font-medium">Bills</th>
                      <th className="px-4 py-3 text-center font-medium">Avg. Bill</th>
                      <th className="px-4 py-3 text-right font-medium">Total Sales</th>
                    </tr>
                  </thead>

                  <tbody>
                    {[...monthly].reverse().map((m) => (
                      <tr
                        key={m.month}
                        onClick={() => setSelectedMonth(m.month)}
                        className={`cursor-pointer border-b border-velvet/5 hover:bg-gold/10 ${
                          activeMonth === m.month
                            ? 'bg-gold/10'
                            : ''
                        }`}
                      >
                        <td className="px-4 py-3 font-semibold text-velvet">
                          {m.label}
                        </td>

                        <td className="px-4 py-3 text-center tabular-nums">
                          {m.bills}
                        </td>

                        <td className="px-4 py-3 text-center tabular-nums">
                          {formatCurrency(
                            m.bills ? m.sales / m.bills : 0
                          )}
                        </td>

                        <td className="px-4 py-3 text-right font-semibold tabular-nums">
                          {formatCurrency(m.sales)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

      </section>

      {/* RECENT TRANSACTIONS */}
      <section className="card overflow-hidden">
        <h2 className="px-5 pb-3 pt-5 font-display text-lg font-semibold text-velvet">
          Recent transactions
        </h2>

        {recent.length === 0 ? (
          <p className="px-5 pb-8 text-sm text-ink/60">
            No bills yet. Bills you make on the Menu / Billing page appear here.
          </p>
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
                  <tr
                    key={b._id}
                    onClick={() => setSelected(b)}
                    className="cursor-pointer border-b border-velvet/5 hover:bg-gold/10"
                  >
                    <td className="px-5 py-3 font-semibold text-velvet">
                      {b.billNumber}
                    </td>

                    <td className="px-3 py-3">
                      {formatDate(b.createdAt)}
                    </td>

                    <td className="px-3 py-3">
                      {formatTime(b.createdAt)}
                    </td>

                    <td className="px-3 py-3 text-center tabular-nums">
                      {b.itemCount}
                    </td>

                    <td className="px-5 py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(b.grandTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <ReceiptModal
          bill={selected}
          onClose={() => setSelected(null)}
        />
      )}

    </div>
  );
}
