import { useState } from 'react';
import { Printer } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { monthlySummary, monthsWithData } from '../lib/monthly';
import { monthName, today, ugx } from '../lib/format';
import type { DB } from '../lib/types';

type Sum = ReturnType<typeof monthlySummary>;

const Row = ({ label, value, strong, note }: { label: string; value: string; strong?: boolean; note?: string }) => (
  <tr className={strong ? 'font-extrabold border-t-2 border-current' : 'border-b border-black/20'}>
    <td className="py-1 pr-3">{label}{note && <span className="block text-xs font-normal opacity-70">{note}</span>}</td>
    <td className="py-1 text-right whitespace-nowrap">{value}</td>
  </tr>
);

/** Plain table; used both on screen and in the printed sheet */
export function SummaryTable({ s, db }: { s: Sum; db: DB }) {
  return (
    <div className="grid gap-4">
      <table className="w-full text-base">
        <tbody>
          <Row label="Orders taken" value={String(s.orders)} />
          <Row label="Revenue (orders booked, not cancelled)" value={ugx(s.revenue)} />
          <Row label="Delivered sales" value={ugx(s.deliveredSales)} note="cakes delivered this month" />
          <Row label="Money received (all payments)" value={ugx(s.received)} />
          <Row label="of which deposits for cakes not yet delivered" value={ugx(s.deposits)} />
          <Row label="Still owed on this month's orders" value={ugx(s.outstanding)} />
          <Row label="Total expenses" value={ugx(s.expenses)} />
          <Row label="Actual profit" value={ugx(s.profit)} strong note="delivered sales minus expenses" />
          <Row label="Cash left (received minus expenses)" value={ugx(s.cash)} />
        </tbody>
      </table>
      <div>
        <h3 className="font-extrabold mb-1">Expenses by type</h3>
        {s.expensesByCategory.length === 0 ? <p className="opacity-70">No expenses recorded.</p> : (
          <table className="w-full"><tbody>{s.expensesByCategory.map(([k, v]) => <Row key={k} label={k} value={ugx(v)} />)}</tbody></table>
        )}
      </div>
      <div>
        <h3 className="font-extrabold mb-1">Best sellers</h3>
        {s.bestSellers.length === 0 ? <p className="opacity-70">No orders this month.</p> : (
          <table className="w-full"><tbody>{s.bestSellers.map((p) => <Row key={p.name} label={`${p.name} (${p.count})`} value={ugx(p.revenue)} />)}</tbody></table>
        )}
      </div>
      <p className="text-xs opacity-70">All amounts in UGX. Prepared from {db.settings.businessName}'s own records; not an audited statement.</p>
    </div>
  );
}

export function MonthlySummaryCard() {
  const { db } = useStore();
  const ui = useUI();
  const months = monthsWithData(db);
  const [key, setKey] = useState(months[0]);
  const s = monthlySummary(db, months.includes(key) ? key : months[0]);
  const print = () => ui.print(
    <div className="print-sheet p-6">
      <h1 className="text-2xl font-extrabold">{db.settings.businessName}</h1>
      <h2 className="text-xl font-bold mb-1">Monthly summary - {monthName(s.key)}</h2>
      <p className="mb-4">{[db.settings.ownerName, db.settings.phone, db.settings.address].filter(Boolean).join(' · ')} · printed {today()}</p>
      <SummaryTable s={s} db={db} />
    </div>,
  );
  return (
    <section className="card mb-4" aria-label="Monthly summary">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
        <div>
          <h2 className="font-extrabold text-lg">Monthly summary for your accountant</h2>
          <p className="text-muted">One clean page: revenue, expenses, deposits, what is owed, real profit and best sellers.</p>
        </div>
        <div className="flex flex-wrap gap-2 items-end">
          <label className="grid gap-1"><span className="label">Month</span>
            <select className="input !w-auto" value={s.key} onChange={(e) => setKey(e.target.value)}>{months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}</select>
          </label>
          <button className="btn btn-primary" onClick={print}><Printer size={20} /> Print / Save as PDF</button>
        </div>
      </div>
      <SummaryTable s={s} db={db} />
    </section>
  );
}
