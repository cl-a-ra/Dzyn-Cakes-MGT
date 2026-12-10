import { useState } from 'react';
import { FileUp, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Empty, PageHeader, Stat, Tabs } from '../components/ui';
import { balance, finance, inPeriod, type Period } from '../lib/calc';
import { downloadFile, niceDate, today, ugx, uid } from '../lib/format';
import { repo } from '../lib/store/localRepository';
import type { DocItem } from '../lib/types';

type Tab = 'overview' | 'expenses' | 'documents';

export default function Finances() {
  const store = useStore();
  const { db } = store;
  const ui = useUI();
  const tab: Tab = (['overview', 'expenses', 'documents'] as string[]).includes(ui.sub) ? (ui.sub as Tab) : 'overview';
  const [period, setPeriod] = useState<Period>('month');
  const f = finance(db, period);

  return (
    <div>
      <PageHeader title="Finances" sub="Money in, money out, and what you really earn"
        actions={<button className="btn btn-primary" onClick={() => ui.open({ kind: 'expense' })}><Plus size={20} /> Add expense</button>} />
      <Tabs<Tab> value={tab} onChange={(t) => ui.go('finances', t === 'overview' ? '' : t)} tabs={[{ id: 'overview', label: 'Overview' }, { id: 'expenses', label: 'Expenses' }, { id: 'documents', label: 'Documents' }]} />
      {tab !== 'documents' && (
        <div className="flex gap-2 mb-4" role="group" aria-label="Period">
          {([['month', 'This month'], ['lastMonth', 'Last month'], ['all', 'All time']] as [Period, string][]).map(([p, l]) => (
            <button key={p} className={`btn btn-sm ${period === p ? 'btn-primary' : ''}`} aria-pressed={period === p} onClick={() => setPeriod(p)}>{l}</button>
          ))}
        </div>
      )}
      {tab === 'overview' && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <Stat label="Sales booked" value={ugx(f.sales)} sub="all orders taken (not cancelled)" />
            <Stat label="Money received" value={ugx(f.received)} tone="ok" sub="deposits + payments in hand" />
            <Stat label="Still owed to you" value={ugx(f.outstanding)} tone={f.outstanding > 0 ? 'warn' : 'ok'} sub="outstanding balances" />
            <Stat label="Spent" value={ugx(f.expenses)} sub="all expenses" />
            <Stat label="Delivered sales" value={ugx(f.earned)} sub="cakes already delivered" />
            <Stat label="PROFIT" value={ugx(f.profit)} tone={f.profit > 0 ? 'ok' : f.profit < 0 && f.earned > 0 ? 'warn' : undefined} sub={f.profit < 0 && f.earned === 0 ? 'no cakes delivered yet' : 'delivered sales − spent'} />
          </div>
          <p className="card text-sm text-muted">
            <b className="text-ink">Money received is not profit.</b> Deposits are money you hold for cakes not yet delivered. Profit = delivered sales − what you spent. Cash left after spending: <b className="text-ink">{ugx(f.cash)}</b>.
          </p>
          <section>
            <h2 className="font-extrabold text-lg mb-2">Money received</h2>
            <ul className="grid gap-2">
              {db.orders.flatMap((o) => o.payments.map((p) => ({ o, p }))).filter(({ p }) => inPeriod(p.date, period)).sort((a, b) => b.p.date.localeCompare(a.p.date)).slice(0, 15).map(({ o, p }) => (
                <li key={p.id}><button className="card !p-3 w-full flex justify-between text-left" onClick={() => ui.open({ kind: 'order', id: o.id })}><span><b>{o.customerName}</b><span className="block text-sm text-muted">{p.note || 'Payment'} · {niceDate(p.date)}</span></span><b className="text-okink">+{ugx(p.amount)}</b></button></li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="font-extrabold text-lg mb-2">Outstanding balances</h2>
            {db.orders.filter((o) => o.status !== 'cancelled' && balance(o) > 0).length === 0 ? <Empty text="Nobody owes you anything 🎉" /> : (
              <ul className="grid gap-2">
                {db.orders.filter((o) => o.status !== 'cancelled' && balance(o) > 0).sort((a, b) => balance(b) - balance(a)).map((o) => (
                  <li key={o.id}><button className="card !p-3 w-full flex justify-between text-left !bg-warn !border-warnline text-warnink" onClick={() => ui.open({ kind: 'order', id: o.id })}><span><b>{o.customerName}</b><span className="block text-sm">{o.productName} · {niceDate(o.deliveryDate)}</span></span><b>{ugx(balance(o))}</b></button></li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      {tab === 'expenses' && <Expenses period={period} />}
      {tab === 'documents' && <Documents />}
    </div>
  );
}

function Expenses({ period }: { period: Period }) {
  const store = useStore();
  const { db } = store;
  const ui = useUI();
  const list = db.expenses.filter((e) => inPeriod(e.date, period)).sort((a, b) => b.date.localeCompare(a.date));
  const byCat = new Map<string, number>();
  list.forEach((e) => byCat.set(e.category, (byCat.get(e.category) || 0) + e.amount));
  const total = list.reduce((s, e) => s + e.amount, 0);
  return (
    <div className="grid gap-4">
      <div className="card">
        <div className="flex justify-between font-extrabold text-lg mb-2"><span>Total spent</span><span>{ugx(total)}</span></div>
        {[...byCat.entries()].sort((a, b) => b[1] - a[1]).map(([c, v]) => (
          <div key={c} className="mb-2">
            <div className="flex justify-between text-sm"><span>{c}</span><b>{ugx(v)}</b></div>
            <div className="h-2 rounded-full bg-surface2"><div className="h-2 rounded-full bg-primary" style={{ width: `${(v / total) * 100}%` }} /></div>
          </div>
        ))}
      </div>
      {list.length === 0 ? <Empty text="No expenses in this period."><button className="btn btn-primary" onClick={() => ui.open({ kind: 'expense' })}>Add an expense</button></Empty> : (
        <ul className="grid gap-2">
          {list.map((e) => (
            <li key={e.id} className="card !p-3 flex items-center gap-3">
              <span className="flex-1 min-w-0"><b className="block truncate">{e.description}</b><span className="text-sm text-muted">{e.category} · {niceDate(e.date)}{e.supplierId ? ` · ${db.suppliers.find((s) => s.id === e.supplierId)?.name || ''}` : ''}</span></span>
              <b>{ugx(e.amount)}</b>
              <button className="btn btn-ghost !px-2" aria-label={`Delete expense ${e.description}`} onClick={() => { const tid = store.remove('expenses', e.id); ui.toast('Expense moved to the recycle bin', { tone: 'info', action: tid ? { label: 'Undo', run: () => store.restore(tid) } : undefined }); }}><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Documents() {
  const store = useStore();
  const ui = useUI();
  const [kind, setKind] = useState<DocItem['kind']>('Invoice');
  const upload = async (file: File) => {
    const id = uid('doc');
    await repo.putBlob(id, file);
    store.upsert('documents', { id, title: file.name, kind, mime: file.type || 'application/octet-stream', date: today(), size: file.size });
    ui.toast('Document saved on this device 📁');
  };
  const open = async (d: DocItem) => {
    const b = await repo.getBlob(d.id);
    if (b) downloadFile(d.title, b, d.mime);
  };
  return (
    <div className="grid gap-3">
      <div className="card flex flex-wrap gap-2 items-center">
        <select className="input !w-auto" aria-label="Document type" value={kind} onChange={(e) => setKind(e.target.value as DocItem['kind'])}>{['Invoice', 'Receipt', 'Other'].map((k) => <option key={k}>{k}</option>)}</select>
        <label className="btn btn-primary cursor-pointer"><FileUp size={20} /> Add a document<input type="file" className="sr-only" aria-label="Add a document" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ''; }} /></label>
        <span className="text-sm text-muted">Photos of receipts, PDFs of invoices, supplier papers…</span>
      </div>
      {store.db.documents.length === 0 ? <Empty text="No documents saved yet." /> : (
        <ul className="grid gap-2">
          {store.db.documents.map((d) => (
            <li key={d.id} className="card !p-3 flex items-center gap-3">
              <span className="flex-1 min-w-0"><b className="block truncate">{d.title}</b><span className="text-sm text-muted">{d.kind} · {niceDate(d.date)} · {Math.max(1, Math.round(d.size / 1024))} KB</span></span>
              <button className="btn btn-sm" onClick={() => void open(d)}>Open</button>
              <button className="btn btn-ghost !px-2" aria-label={`Delete ${d.title}`} onClick={() => { const tid = store.remove('documents', d.id); ui.toast('Document moved to the recycle bin', { tone: 'info', action: tid ? { label: 'Undo', run: () => store.restore(tid) } : undefined }); }}><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
