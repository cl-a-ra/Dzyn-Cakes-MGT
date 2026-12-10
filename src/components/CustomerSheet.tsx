import { useState } from 'react';
import { Cake, Phone, Share2, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Sheet, StatusBadge } from './ui';
import { balance, isOpen, paid } from '../lib/calc';
import { niceDate, ugx } from '../lib/format';
import { birthdayOfferText, customerBalanceText, orderMessage, daysToBirthday, waUrl } from '../lib/messages';

export function CustomerSheet({ id }: { id: string }) {
  const store = useStore();
  const ui = useUI();
  const c = store.db.customers.find((x) => x.id === id);
  const [form, setForm] = useState(() => (c ? { ...c } : null));
  if (!c || !form) return null;
  const orders = store.db.orders.filter((o) => o.customerId === c.id || (!o.customerId && o.customerName === c.name));
  const live = orders.filter((o) => o.status !== 'cancelled');
  const spent = live.reduce((s, o) => s + paid(o), 0);
  const owed = live.reduce((s, o) => s + balance(o), 0);
  const current = orders.filter(isOpen);
  const previous = orders.filter((o) => !isOpen(o));
  const payments = orders.flatMap((o) => o.payments.map((p) => ({ ...p, order: o }))).sort((a, b) => b.date.localeCompare(a.date));
  const dirty = form.name !== c.name || form.phone !== c.phone || form.address !== c.address || form.notes !== c.notes || (form.birthday || '') !== (c.birthday || '') || (form.favouriteFlavors || '') !== (c.favouriteFlavors || '');

  const Row = ({ o }: { o: (typeof orders)[number] }) => (
    <li>
      <button className="w-full text-left card !p-3 flex items-center justify-between gap-2" onClick={() => ui.open({ kind: 'order', id: o.id })}>
        <span>
          <span className="font-bold block">{o.productName}</span>
          <span className="text-sm text-muted">{niceDate(o.deliveryDate, true)} · {ugx(o.totalPrice)}</span>
        </span>
        <span className="text-right shrink-0">
          <StatusBadge status={o.status} />
          <span className={`block text-sm font-bold ${balance(o) > 0 && o.status !== 'cancelled' ? 'text-warnink' : 'text-okink'}`}>{o.status === 'cancelled' ? '-' : balance(o) > 0 ? `Owes ${ugx(balance(o))}` : 'Paid ✓'}</span>
        </span>
      </button>
    </li>
  );

  return (
    <Sheet title={c.name} onClose={ui.close} wide
      footer={<>
        <button className="btn btn-primary flex-1" disabled={!dirty} onClick={() => { store.upsert('customers', form); ui.toast('Customer saved'); }}>Save changes</button>
        <button className="btn btn-primary flex-1" onClick={() => ui.open({ kind: 'newOrder', prefill: { customerName: c.name, phone: c.phone, address: c.address } })}>+ New order</button>
      </>}>
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl p-3 bg-surface2"><div className="text-sm text-muted font-semibold">Total paid</div><div className="text-xl font-extrabold">{ugx(spent)}</div></div>
          <div className={`rounded-2xl p-3 ${owed > 0 ? 'bg-warn text-warnink' : 'bg-ok text-okink'}`}><div className="text-sm font-semibold">Balance owed</div><div className="text-xl font-extrabold">{ugx(owed)}</div></div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block"><span className="label">Name</span><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="block"><span className="label">Phone</span><input className="input" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
          <label className="block sm:col-span-2"><span className="label">Address</span><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
          <label className="block sm:col-span-2"><span className="label">Likes, dislikes & notes</span><textarea rows={2} className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="block"><span className="label">Birthday</span><input className="input" type="date" value={form.birthday || ''} onChange={(e) => setForm({ ...form, birthday: e.target.value })} /></label>
          <label className="block"><span className="label">Favourite flavours</span><input className="input" placeholder="e.g. Red velvet, lemon" value={form.favouriteFlavors || ''} onChange={(e) => setForm({ ...form, favouriteFlavors: e.target.value })} /></label>
        </div>
        {daysToBirthday(c.birthday) !== undefined && daysToBirthday(c.birthday)! <= 30 && c.phone && (
          <a className="btn btn-primary" target="_blank" rel="noreferrer" href={waUrl(c.phone, birthdayOfferText(c, store.db.settings))}><Cake size={18} /> Send birthday cake offer on WhatsApp ({daysToBirthday(c.birthday) === 0 ? 'today' : `in ${daysToBirthday(c.birthday)} days`})</a>
        )}
        {c.phone && (owed > 0 || current.length > 0) && (
          <div className="grid gap-2">
            {owed > 0 && <a className="btn" target="_blank" rel="noreferrer" href={waUrl(c.phone, customerBalanceText(c, owed, live.filter((o) => balance(o) > 0).length, store.db.settings))}><Share2 size={18} /> Balance reminder on WhatsApp ({ugx(owed)})</a>}
            {current[0] && <a className="btn" target="_blank" rel="noreferrer" href={waUrl(c.phone, orderMessage('ready', current[0], store.db.settings))}><Share2 size={18} /> "Cake is ready" for {current[0].productName}</a>}
            {current[0] && <a className="btn" target="_blank" rel="noreferrer" href={waUrl(c.phone, orderMessage('deliveryDay', current[0], store.db.settings))}><Share2 size={18} /> Delivery-day message for {current[0].productName}</a>}
          </div>
        )}
        {c.phone && <a className="btn" href={`tel:${c.phone}`}><Phone size={18} /> Call {c.phone}</a>}
        <div>
          <h3 className="font-bold mb-2">Current orders ({current.length})</h3>
          <ul className="grid gap-2">{current.map((o) => <Row key={o.id} o={o} />)}</ul>
          {current.length === 0 && <p className="text-muted">No current orders.</p>}
        </div>
        <div>
          <h3 className="font-bold mb-2">Payment history ({payments.length})</h3>
          {payments.length === 0 ? <p className="text-muted">No payments yet.</p> : (
            <ul className="grid gap-2">
              {payments.map((p) => (
                <li key={p.id}>
                  <button className="w-full text-left card !p-3 flex items-center justify-between gap-2" onClick={() => ui.open({ kind: 'order', id: p.order.id })}>
                    <span>
                      <span className="font-bold block">{niceDate(p.date, true)} · {p.note || 'Payment'}</span>
                      <span className="text-sm text-muted">{p.order.productName} ({p.order.id})</span>
                    </span>
                    <b className="text-okink shrink-0 text-lg">{ugx(p.amount)}</b>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {payments.length > 0 && <p className="mt-2 font-bold">Total paid: {ugx(payments.reduce((s, p) => s + p.amount, 0))}</p>}
        </div>
        <div>
          <h3 className="font-bold mb-2">Previous orders ({previous.length})</h3>
          <ul className="grid gap-2">{previous.map((o) => <Row key={o.id} o={o} />)}</ul>
          {previous.length === 0 && <p className="text-muted">Nothing yet.</p>}
        </div>
        <button className="btn btn-warn" onClick={() => {
          const tid = store.remove('customers', c.id);
          ui.close();
          ui.toast('Customer moved to the recycle bin', { tone: 'info', action: tid ? { label: 'Undo', run: () => store.restore(tid) } : undefined });
        }}><Trash2 size={18} /> Delete customer</button>
      </div>
    </Sheet>
  );
}
