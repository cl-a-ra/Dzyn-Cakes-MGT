import { useState } from 'react';
import { Printer, Sparkles } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { PageHeader, Stat } from '../components/ui';
import { finance, recipeCost } from '../lib/calc';
import { categoryStats, localInsights, monthlyOrderCounts, monthlyRevenue, productStats, topIngredientsByCost } from '../lib/insights';
import { monthName, today, ugx } from '../lib/format';
import type { DB } from '../lib/types';
import { MonthlySummaryCard } from '../components/MonthlySummary';

function Bars({ rows, fmt }: { rows: { label: string; value: number }[]; fmt: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-2">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between text-sm gap-2"><span className="truncate">{r.label}</span><b className="shrink-0">{fmt(r.value)}</b></div>
          <div className="h-3 rounded-full bg-surface2"><div className="h-3 rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

function ReportBody({ db, print }: { db: DB; print?: boolean }) {
  const f = finance(db, 'all');
  const m = finance(db, 'month');
  const products = productStats(db).slice(0, 6);
  const margins = db.recipes.map((r) => ({ label: r.name, value: Math.round(recipeCost(r, db.inventory, db.settings).margin) })).sort((a, b) => b.value - a.value).slice(0, 6);
  const months = monthlyRevenue(db).slice(-6);
  const busy = monthlyOrderCounts(db).slice(0, 4);
  const ing = topIngredientsByCost(db);
  const cats = categoryStats(db);
  const Card = ({ title, children }: { title: string; children: React.ReactNode }) => <section className={print ? 'mb-4' : 'card'}><h2 className="font-extrabold text-lg mb-2">{title}</h2>{children}</section>;
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Sales this month" value={ugx(m.sales)} />
        <Stat label="Profit this month" value={ugx(m.profit)} tone={m.profit > 0 ? 'ok' : m.profit < 0 && m.earned > 0 ? 'warn' : undefined} />
        <Stat label="All-time sales" value={ugx(f.sales)} />
        <Stat label="Owed to you" value={ugx(f.outstanding)} tone={f.outstanding > 0 ? 'warn' : 'ok'} />
      </div>
      <div className={print ? '' : 'grid lg:grid-cols-2 gap-4'}>
        <Card title="Best sellers (cakes ordered)"><Bars rows={products.map((p) => ({ label: p.name, value: p.count }))} fmt={(n) => `${n}`} /></Card>
        <Card title="Sales by month"><Bars rows={months.map((x) => ({ label: x.label, value: x.value }))} fmt={ugx} /></Card>
        <Card title="Highest profit margin"><Bars rows={margins} fmt={(n) => `${n}%`} /></Card>
        <Card title="Most expensive ingredients (per unit)"><Bars rows={ing.map((i) => ({ label: `${i.name} / ${i.unit}`, value: i.unitCost }))} fmt={ugx} /></Card>
        <Card title="Busiest months"><Bars rows={busy.map(([k, v]) => ({ label: monthName(k), value: v }))} fmt={(n) => `${n} orders`} /></Card>
        <Card title="Orders by category"><Bars rows={cats.map(([k, v]) => ({ label: k, value: v }))} fmt={(n) => `${n}`} /></Card>
      </div>
    </div>
  );
}

export default function Reports() {
  const { db } = useStore();
  const ui = useUI();
  const insights = localInsights(db);
  const [ai, setAi] = useState<{ title: string; description: string; type: string }[] | null>(null);
  const [busy, setBusy] = useState(false);

  const askAI = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/ai/insights', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orders: db.orders.slice(0, 40), inventory: db.inventory, finances: finance(db, 'all'), recipes: db.recipes.map((r) => r.name) }) });
      const d = await res.json();
      if (!res.ok || !d.insights) throw new Error(d.error || 'No answer');
      setAi(d.insights);
    } catch {
      ui.toast('AI tips are not available right now (no key or no internet). The tips above still work.', { tone: 'info' });
    } finally { setBusy(false); }
  };

  const printIt = () => ui.print(
    <div className="print-sheet p-4">
      <h1 className="text-2xl font-extrabold">{db.settings.businessName} - Business report</h1>
      <p className="mb-3">Printed {today()}</p>
      <ul className="mb-4 list-disc pl-5">{insights.map((i, k) => <li key={k}>{i.text}</li>)}</ul>
      <ReportBody db={db} print />
    </div>,
  );

  return (
    <div>
      <PageHeader title="Reports" sub="How your bakery is doing, in plain words" actions={<button className="btn" onClick={printIt}><Printer size={20} /> Print / Save PDF</button>} />
      <MonthlySummaryCard />
      <section className="card mb-4">
        <h2 className="font-extrabold text-lg mb-2">What stands out</h2>
        <ul className="grid gap-2">
          {insights.map((i, k) => (
            <li key={k} className={`rounded-xl p-3 font-semibold ${i.tone === 'warn' ? 'bg-warn text-warnink' : i.tone === 'ok' ? 'bg-ok text-okink' : 'bg-surface2'}`}>{i.text}</li>
          ))}
        </ul>
        <div className="mt-3">
          <button className="btn" onClick={askAI} disabled={busy}><Sparkles size={20} /> {busy ? 'Thinking…' : 'Extra tips from AI (optional)'}</button>
          {ai && <ul className="grid gap-2 mt-3">{ai.map((i, k) => <li key={k} className="rounded-xl p-3 bg-info text-infoink"><b>{i.title}</b><br />{i.description}</li>)}</ul>}
        </div>
      </section>
      <ReportBody db={db} />
    </div>
  );
}
