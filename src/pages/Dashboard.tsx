import { AlertTriangle, Cake, ChevronRight, Clock, Plus, Receipt } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Stat, StatusBadge } from '../components/ui';
import { balance, byDelivery, finance, isOpen, isOverdue, lowStock, upcomingOrders } from '../lib/calc';
import { addDays, greeting, niceDate, today, ugx } from '../lib/format';
import { enabledReminders } from '../lib/reminders';
import type { Order } from '../lib/types';

function OrderRow({ o, flag }: { o: Order; flag?: string }) {
  const ui = useUI();
  return (
    <li>
      <button className="w-full text-left card !p-3 flex items-center justify-between gap-3" onClick={() => ui.open({ kind: 'order', id: o.id })}>
        <span className="min-w-0">
          <span className="font-bold block truncate">{o.productName}{o.quantity > 1 ? ` ×${o.quantity}` : ''}</span>
          <span className="text-sm text-muted block truncate">{o.customerName} · {niceDate(o.deliveryDate)}{o.deliveryTime ? ` ${o.deliveryTime}` : ''}</span>
        </span>
        <span className="text-right shrink-0">
          {flag ? <span className="badge badge-warn">{flag}</span> : <StatusBadge status={o.status} />}
          {balance(o) > 0 && <span className="block text-xs font-bold text-warnink mt-1">Owes {ugx(balance(o))}</span>}
        </span>
      </button>
    </li>
  );
}

function Section({ title, count, children, tone, link }: { title: string; count?: number; children: React.ReactNode; tone?: 'warn'; link?: () => void }) {
  return (
    <section className={`rounded-2xl border p-3 sm:p-4 ${tone === 'warn' ? 'bg-warn border-warnline' : 'bg-surface border-line'}`}>
      <div className="flex items-center justify-between mb-2">
        <h2 className={`font-extrabold text-lg ${tone === 'warn' ? 'text-warnink' : ''}`}>{title}{count !== undefined && count > 0 ? ` (${count})` : ''}</h2>
        {link && <button className="text-link font-bold inline-flex items-center min-h-10" onClick={link}>See all <ChevronRight size={18} /></button>}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const { db } = useStore();
  const ui = useUI();
  const t = today();
  const g = greeting(db.settings.ownerName);
  const todays = db.orders.filter((o) => o.deliveryDate === t && o.status !== 'cancelled');
  const toPrepare = db.orders.filter((o) => (o.status === 'pending' || o.status === 'confirmed' || o.status === 'preparing') && o.deliveryDate <= addDays(t, 3)).sort(byDelivery);
  const upcoming = upcomingOrders(db, 7).filter((o) => o.deliveryDate > t);
  const now = new Date();
  const nowHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const happeningNow = db.orders.filter((o) => isOpen(o) && o.deliveryDate === t && (o.status === 'ready' || (o.deliveryTime && Math.abs(timeDiff(o.deliveryTime, nowHM)) <= 120)));
  const m = finance(db, 'month');
  const todaySales = db.orders.flatMap((o) => o.payments).filter((p) => p.date === t).reduce((s, p) => s + p.amount, 0);
  const overdue = db.orders.filter(isOverdue);
  const low = db.inventory.filter(lowStock);
  const owing = db.orders.filter((o) => o.status !== 'cancelled' && balance(o) > 0).sort((a, b) => balance(b) - balance(a));
  const reminders = enabledReminders(db).filter((r) => r.urgent);
  const isEmpty = !db.orders.length && !db.expenses.length && !db.inventory.length && !db.customers.length && !db.recipes.length;

  return (
    <div className="grid gap-4">
      <div className="rounded-3xl bg-surface2 border border-line p-5">
        <h1 className="text-2xl sm:text-3xl font-extrabold">{g.hello}</h1>
        <p className="text-lg text-muted">{g.local} {todays.length ? `You have ${todays.length} cake${todays.length > 1 ? 's' : ''} for today.` : 'No cakes due today - a calm day.'}</p>
        <div className="flex flex-wrap gap-2 mt-3">
          <button className="btn btn-primary" onClick={() => ui.open({ kind: 'newOrder' })}><Plus size={20} /> New order</button>
          <button className="btn" onClick={() => ui.open({ kind: 'expense' })}><Receipt size={20} /> Add expense</button>
        </div>
      </div>

      {isEmpty && (
        <section className="rounded-2xl border border-line bg-surface p-6 text-center grid gap-3 justify-items-center" aria-label="Getting started">
          <div className="text-4xl" aria-hidden="true">🎂</div>
          <h2 className="text-xl font-extrabold">Your bakery is ready for its first order</h2>
          <p className="text-muted max-w-md">Nothing has been added yet, so there is nothing to show. Add an order and this page will fill up with today's cakes, money and stock.</p>
          <div className="flex flex-wrap gap-2 justify-center">
            <button className="btn btn-primary" onClick={() => ui.open({ kind: 'newOrder' })}><Plus size={20} /> Add your first order</button>
            <button className="btn" onClick={() => ui.go('inventory')}>Add ingredients</button>
          </div>
        </section>
      )}

      {!isEmpty && (overdue.length > 0 || low.length > 0 || reminders.length > 0) && (
        <Section title="Needs your attention" tone="warn">
          <ul className="grid gap-2">
            {overdue.length > 0 && <li><button className="btn btn-warn w-full justify-start text-left" onClick={() => ui.go('orders', 'unpaid')}><AlertTriangle size={20} /> {overdue.length} overdue payment{overdue.length > 1 ? 's' : ''} · {ugx(overdue.reduce((s, o) => s + balance(o), 0))}</button></li>}
            {low.length > 0 && <li><button className="btn btn-warn w-full justify-start text-left" onClick={() => ui.go('inventory')}><AlertTriangle size={20} /> Low stock: {low.slice(0, 3).map((i) => i.name).join(', ')}{low.length > 3 ? ` +${low.length - 3}` : ''}</button></li>}
            {reminders.filter((r) => r.type === 'supplier' || r.type === 'baking').slice(0, 3).map((r) => <li key={r.id}><button className="btn btn-warn w-full justify-start text-left" onClick={() => ui.go(r.link.slice(1) as 'planner')}><Clock size={20} /> {r.title}</button></li>)}
            {reminders.filter((r) => r.type === 'birthday').slice(0, 3).map((r) => <li key={r.id}><button className="btn w-full justify-start text-left" onClick={() => r.customerId && ui.open({ kind: 'customer', id: r.customerId })}><Cake size={20} /> {r.title}</button></li>)}
          </ul>
        </Section>
      )}

      {!isEmpty && <>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Received today" value={ugx(todaySales)} tone={todaySales > 0 ? 'ok' : undefined} />
        <Stat label="Revenue this month" value={ugx(m.sales)} sub={`${ugx(m.received)} received`} />
        <Stat label="Customers still owe" value={ugx(m.outstanding)} tone={m.outstanding > 0 ? 'warn' : 'ok'} sub={`${owing.length} order${owing.length === 1 ? '' : 's'}`} />
        <Stat label="Profit this month" value={ugx(m.profit)} tone={m.profit > 0 ? 'ok' : undefined} sub={m.earned === 0 && m.profit < 0 ? 'no cakes delivered yet this month' : 'delivered sales − spending'} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Section title="Today's orders" count={todays.length} link={() => ui.go('orders')}>
          {todays.length ? <ul className="grid gap-2">{todays.map((o) => <OrderRow key={o.id} o={o} />)}</ul> : <p className="text-muted">Nothing due today.</p>}
        </Section>
        <Section title="Happening now" count={happeningNow.length}>
          {happeningNow.length ? <ul className="grid gap-2">{happeningNow.map((o) => <OrderRow key={o.id} o={o} flag={o.status === 'ready' ? 'Ready to go' : 'Due soon'} />)}</ul> : <p className="text-muted">No deliveries on their way right now.</p>}
        </Section>
        <Section title="To prepare" count={toPrepare.length} link={() => ui.go('planner')}>
          {toPrepare.length ? <ul className="grid gap-2">{toPrepare.slice(0, 5).map((o) => <OrderRow key={o.id} o={o} />)}</ul> : <p className="text-muted">Everything is prepared. Lovely!</p>}
        </Section>
        <Section title="Coming up this week" count={upcoming.length} link={() => ui.go('orders')}>
          {upcoming.length ? <ul className="grid gap-2">{upcoming.slice(0, 5).map((o) => <OrderRow key={o.id} o={o} />)}</ul> : <p className="text-muted">No more orders this week yet.</p>}
        </Section>
        <Section title="Customers who owe money" count={owing.length} link={() => ui.go('orders', 'unpaid')}>
          {owing.length ? <ul className="grid gap-2">{owing.slice(0, 4).map((o) => <OrderRow key={o.id} o={o} flag={isOverdue(o) ? 'Overdue' : undefined} />)}</ul> : <p className="text-muted">Nobody owes you. Well done!</p>}
        </Section>
        <Section title="Low stock" count={low.length} link={() => ui.go('inventory')}>
          {low.length ? (
            <ul className="grid gap-2">{low.slice(0, 5).map((i) => (
              <li key={i.id} className="card !p-3 flex justify-between"><span className="font-bold">{i.name}</span><span className="font-bold text-warnink">{i.quantity} {i.unit} left</span></li>
            ))}</ul>
          ) : <p className="text-muted">All ingredients are well stocked.</p>}
        </Section>
      </div>

      <Section title="Recent activity">
        <ul className="grid gap-1">
          {db.activity.slice(0, 6).map((a) => <li key={a.id} className="text-sm"><span className="text-muted">{new Date(a.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> · {a.text}</li>)}
          {db.activity.length === 0 && <li className="text-muted">Nothing yet - add your first order!</li>}
        </ul>
      </Section>
      </>}
    </div>
  );
}

function timeDiff(a: string, b: string) {
  const [ah, am] = a.split(':').map(Number);
  const [bh, bm] = b.split(':').map(Number);
  return ah * 60 + am - (bh * 60 + bm);
}
