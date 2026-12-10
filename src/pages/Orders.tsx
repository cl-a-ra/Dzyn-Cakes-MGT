import { useMemo, useState } from 'react';
import { ClipboardPaste, Plus } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Empty, PageHeader, StatusBadge, Tabs } from '../components/ui';
import { balance, isOverdue, paid } from '../lib/calc';
import { niceDate, ugx } from '../lib/format';
import { pickerStatuses } from '../lib/status';
import Gallery from './Gallery';

type Tab = 'orders' | 'unpaid' | 'gallery';

export default function Orders() {
  const { db } = useStore();
  const ui = useUI();
  const tab: Tab = (['orders', 'unpaid', 'gallery'] as string[]).includes(ui.sub) ? (ui.sub as Tab) : 'orders';
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('Active');
  const [cat, setCat] = useState('All');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.orders
      .filter((o) => (tab === 'unpaid' ? o.status !== 'cancelled' && balance(o) > 0 : true))
      .filter((o) => (status === 'All' ? true : status === 'Active' ? o.status !== 'delivered' && o.status !== 'cancelled' : o.status === status))
      .filter((o) => cat === 'All' || o.category === cat)
      .filter((o) => (!from || o.deliveryDate >= from) && (!to || o.deliveryDate <= to))
      .filter((o) => !s || o.customerName.toLowerCase().includes(s) || o.phone.includes(s) || o.productName.toLowerCase().includes(s))
      .sort((a, b) => (status === 'delivered' || status === 'All' ? b.deliveryDate.localeCompare(a.deliveryDate) : a.deliveryDate.localeCompare(b.deliveryDate)));
  }, [db.orders, tab, q, status, cat, from, to]);

  return (
    <div>
      <PageHeader title="Orders" sub={`${db.orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length} active`}
        actions={<>
          <button className="btn" onClick={() => ui.open({ kind: 'newOrder', whatsapp: true })}><ClipboardPaste size={20} /> From WhatsApp</button>
          <button className="btn btn-primary" onClick={() => ui.open({ kind: 'newOrder' })}><Plus size={20} /> New order</button>
        </>} />
      <Tabs<Tab> value={tab} onChange={(t) => ui.go('orders', t === 'orders' ? '' : t)} tabs={[{ id: 'orders', label: 'All orders' }, { id: 'unpaid', label: 'Unpaid' }, { id: 'gallery', label: 'Cake gallery' }]} />
      {tab === 'gallery' ? <Gallery /> : (
        <>
          <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 mb-4">
            <input className="input lg:col-span-2" type="search" aria-label="Search by customer name" placeholder="Search by customer name…" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="input" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="Active">Active</option><option value="All">All</option>
              {pickerStatuses(db.settings, status).map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
            </select>
            <select className="input" aria-label="Filter by category" value={cat} onChange={(e) => setCat(e.target.value)}>
              {['All', ...db.settings.categories].map((s) => <option key={s}>{s}</option>)}
            </select>
            <div className="flex flex-wrap gap-2 items-center sm:col-span-2 lg:col-span-5">
              <label className="text-sm font-semibold text-muted shrink-0" htmlFor="df">Date from</label>
              <input id="df" className="input !w-auto min-w-0 flex-1" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              <label className="text-sm font-semibold text-muted shrink-0" htmlFor="dt">to</label>
              <input id="dt" className="input !w-auto min-w-0 flex-1" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              {(from || to) && <button className="btn btn-sm" onClick={() => { setFrom(''); setTo(''); }}>Clear</button>}
            </div>
          </div>
          {list.length === 0 ? (
            <Empty text={db.orders.length ? 'No orders match these filters.' : 'No orders yet. Tap "New order" to add your first one.'} />
          ) : (
            <ul className="grid gap-2">
              {list.map((o) => (
                <li key={o.id}>
                  <button className="w-full text-left card !p-3 sm:!p-4 grid sm:grid-cols-[1fr_auto] gap-2 hover:bg-surface2" onClick={() => ui.open({ kind: 'order', id: o.id })}>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-lg">{o.customerName}</span>
                        <StatusBadge status={o.status} />
                        {isOverdue(o) && <span className="badge badge-warn">Overdue</span>}
                      </span>
                      <span className="block">{o.productName}{o.quantity > 1 ? ` ×${o.quantity}` : ''}{o.flavor ? ` · ${o.flavor}` : ''}{o.size ? ` · ${o.size}` : ''}</span>
                      <span className="block text-sm text-muted">{o.fulfilment} {niceDate(o.deliveryDate)}{o.deliveryTime ? ` at ${o.deliveryTime}` : ''}</span>
                    </span>
                    <span className="sm:text-right">
                      <span className="block font-extrabold">{ugx(o.totalPrice)}</span>
                      {o.status !== 'cancelled' && (balance(o) > 0
                        ? <span className="block text-sm font-bold text-warnink">Paid {ugx(paid(o))} · owes {ugx(balance(o))}</span>
                        : <span className="block text-sm font-bold text-okink">Fully paid ✓</span>)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
