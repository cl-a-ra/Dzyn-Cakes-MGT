import { useState } from 'react';
import { FileText, Pencil, Phone, Share2, Trash2, CheckCircle2 } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Sheet, StatusBadge } from './ui';
import { balance, findRecipe, paid } from '../lib/calc';
import { longDate, ugx } from '../lib/format';
import type { OrderStatus } from '../lib/types';
import { pickerStatuses, S_CANCELLED, S_DELIVERED, S_PREPARING, statusName } from '../lib/status';
import { ORDER_MSG_LABEL, orderMessage, waUrl, type OrderMsg } from '../lib/messages';

export function OrderDetail({ id }: { id: string }) {
  const store = useStore();
  const { db } = store;
  const ui = useUI();
  const [amt, setAmt] = useState('');
  const o = db.orders.find((x) => x.id === id);
  if (!o) return null;
  const bal = balance(o);
  const recipe = findRecipe(db, o);

  const move = (s: OrderStatus) => {
    const r = store.setStatus(o.id, s);
    ui.toast(s === S_DELIVERED ? `Delivered - well done, ${db.settings.ownerName}! 🎉` : r.message, { tone: s === S_CANCELLED ? 'info' : 'ok' });
  };
  const pay = (n: number) => {
    if (!(n > 0)) return;
    store.addPayment(o.id, n, n >= bal ? 'Balance' : 'Payment');
    setAmt('');
    ui.toast(n >= bal ? 'Fully paid. Thank you! 🎉' : `Payment of ${ugx(n)} saved`);
  };
  const del = () => {
    const tid = store.remove('orders', o.id);
    ui.close();
    ui.toast('Order moved to the recycle bin', { tone: 'info', action: tid ? { label: 'Undo', run: () => store.restore(tid) } : undefined });
  };
  const flow = pickerStatuses(db.settings, o.status).filter((x) => x.key !== S_CANCELLED);
  const next = flow[flow.findIndex((x) => x.key === o.status) + 1];

  return (
    <Sheet title={`Order ${o.id}`} onClose={ui.close} wide
      footer={<>
        {o.status !== S_DELIVERED && o.status !== S_CANCELLED && next && (
          <button className="btn btn-primary flex-1" onClick={() => move(next.key)}><CheckCircle2 size={20} /> Mark as {next.name}</button>
        )}
        <button className="btn flex-1" onClick={() => ui.open({ kind: 'invoice', id: o.id })}><FileText size={20} /> Invoice</button>
        <a className="btn" href={waUrl(o.phone, orderMessage('receipt', o, db.settings))} target="_blank" rel="noreferrer" aria-label="Send receipt on WhatsApp"><Share2 size={20} /> WhatsApp</a>
      </>}>
      <div className="grid gap-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xl font-extrabold">{o.productName}{o.quantity > 1 ? ` ×${o.quantity}` : ''}</div>
              <div className="text-muted">{[o.size, o.flavor].filter(Boolean).join(' · ')}</div>
            </div>
            <StatusBadge status={o.status} />
          </div>
          {o.customization && <p className="mt-2 bg-surface2 rounded-xl p-3">“{o.customization}”</p>}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="card">
            <button className="font-bold text-link underline" onClick={() => o.customerId && ui.open({ kind: 'customer', id: o.customerId })}>{o.customerName}</button>
            {o.phone && <div><a className="inline-flex items-center gap-1 font-semibold" href={`tel:${o.phone}`}><Phone size={16} /> {o.phone}</a></div>}
            {o.address && <div className="text-muted">{o.address}</div>}
          </div>
          <div className="card">
            <div className="text-sm font-semibold text-muted">{o.fulfilment}</div>
            <div className="font-bold">{longDate(o.deliveryDate)}</div>
            {o.deliveryTime && <div>{o.deliveryTime}</div>}
          </div>
        </div>

        <div className="card">
          <div className="flex justify-between"><span>Total</span><b>{ugx(o.totalPrice)}</b></div>
          <div className="flex justify-between"><span>Paid so far</span><b className="text-okink">{ugx(paid(o))}</b></div>
          <div className={`flex justify-between text-lg font-extrabold mt-1 pt-1 border-t border-line ${bal > 0 ? 'text-warnink' : 'text-okink'}`}><span>Balance</span><span>{ugx(bal)}</span></div>
          {o.payments.length > 0 && (
            <ul className="text-sm text-muted mt-2">
              {o.payments.map((p) => <li key={p.id}>{longDate(p.date)} · {p.note || 'Payment'} · {ugx(p.amount)}</li>)}
            </ul>
          )}
          {o.status !== S_CANCELLED && bal > 0 && (
            <div className="mt-3 grid gap-2">
              <div className="flex gap-2">
                <input className="input" type="number" inputMode="numeric" min={0} placeholder="Amount received (UGX)" aria-label="Amount received" value={amt} onChange={(e) => setAmt(e.target.value)} />
                <button className="btn btn-primary shrink-0" onClick={() => pay(Number(amt))} disabled={!(Number(amt) > 0)}>Add payment</button>
              </div>
              <button className="btn" onClick={() => pay(bal)}>Customer paid the full balance ({ugx(bal)})</button>
            </div>
          )}
        </div>

        {o.phone && (
          <div>
            <div className="label">Message {o.customerName} on WhatsApp (one tap)</div>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(ORDER_MSG_LABEL) as OrderMsg[]).map((k) => (
                <a key={k} className="btn" target="_blank" rel="noreferrer" href={waUrl(o.phone, orderMessage(k, o, db.settings))}><Share2 size={18} /> {ORDER_MSG_LABEL[k]}</a>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="label">Change status</div>
          <div className="flex flex-wrap gap-2">
            {pickerStatuses(db.settings, o.status).map((s) => (
              <button key={s.key} className={`btn btn-sm ${s.key === o.status ? 'btn-primary' : ''}`} aria-pressed={s.key === o.status} onClick={() => s.key !== o.status && move(s.key)}>{s.name}</button>
            ))}
          </div>
          <p className="text-xs text-muted mt-2">
            {o.stockDeducted ? '✓ Stock for this order has already been taken from inventory (cancelling the order puts it back).' : recipe ? `Moving to "${statusName(db.settings, S_PREPARING)}" will take ingredients for ${recipe.name} from inventory (once).` : 'No recipe linked: stock will not change automatically.'}
          </p>
        </div>

        <div className="flex gap-2">
          <button className="btn flex-1" onClick={() => ui.open({ kind: 'editOrder', id: o.id })}><Pencil size={18} /> Edit</button>
          <button className="btn btn-warn flex-1" onClick={del}><Trash2 size={18} /> Delete</button>
        </div>
      </div>
    </Sheet>
  );
}
