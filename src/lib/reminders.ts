import type { DB } from './types';
import { addDays, niceDate, today, ugx } from './format';
import { balance, isOpen, isOverdue, lowStock } from './calc';
import { buildTasks } from './calendar';

export type ReminderType = 'delivery' | 'balance' | 'lowStock' | 'baking' | 'supplier';
export interface Reminder {
  id: string;
  type: ReminderType;
  title: string;
  detail: string;
  urgent: boolean;
  link: string;
}

export function buildReminders(db: DB): Reminder[] {
  const out: Reminder[] = [];
  const t = today();
  const tomorrow = addDays(t, 1);
  for (const o of db.orders.filter(isOpen)) {
    if (o.deliveryDate === t || o.deliveryDate === tomorrow) {
      out.push({ id: `del-${o.id}-${o.deliveryDate}`, type: 'delivery', urgent: o.deliveryDate === t, link: '/orders',
        title: `${o.fulfilment === 'Delivery' ? 'Delivery' : 'Collection'} ${niceDate(o.deliveryDate).toLowerCase()}${o.deliveryTime ? ' at ' + o.deliveryTime : ''}`, detail: `${o.productName} for ${o.customerName}` });
    }
  }
  for (const o of db.orders.filter(isOverdue)) {
    out.push({ id: `bal-${o.id}-${balance(o)}`, type: 'balance', urgent: true, link: '/orders', title: `${o.customerName} owes ${ugx(balance(o))}`, detail: `${o.productName} - ${niceDate(o.deliveryDate)}` });
  }
  for (const i of db.inventory.filter(lowStock)) {
    out.push({ id: `low-${i.id}-${i.quantity}`, type: 'lowStock', urgent: false, link: '/inventory', title: `Low on ${i.name}`, detail: `${i.quantity} ${i.unit} left (restock below ${i.minThreshold})` });
  }
  for (const k of buildTasks(db, db.orders).filter((x) => x.kind === 'bake' && x.date >= t && x.date <= tomorrow)) {
    out.push({ id: `${k.id}-${k.date}`, type: 'baking', urgent: k.date === t, link: '/planner', title: `${niceDate(k.date)}: ${k.title}`, detail: k.detail });
  }
  for (const s of db.suppliers.filter((x) => x.owing > 0)) {
    if (!s.payDue || s.payDue <= addDays(t, 3)) {
      out.push({ id: `sup-${s.id}-${s.owing}`, type: 'supplier', urgent: !!s.payDue && s.payDue <= t, link: '/suppliers', title: `Pay ${s.name}: ${ugx(s.owing)}`, detail: s.payDue ? `Due ${niceDate(s.payDue)}` : 'No due date set' });
    }
  }
  return out;
}

export function enabledReminders(db: DB) {
  const n = db.settings.notify;
  return buildReminders(db).filter((r) => n[r.type]);
}

/** Show browser notifications (via the service worker when available) for reminders not yet shown today. */
export async function pushReminders(db: DB) {
  if (!db.settings.notify.enabled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return 0;
  const key = `dzyn-notified-${today()}`;
  const seen = new Set<string>(JSON.parse(localStorage.getItem(key) || '[]'));
  const fresh = enabledReminders(db).filter((r) => !seen.has(r.id)).slice(0, 5);
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  for (const r of fresh) {
    const opts: NotificationOptions = { body: r.detail, tag: r.id, icon: '/icon-192.png' };
    if (reg) await reg.showNotification(r.title, opts);
    else new Notification(r.title, opts);
    seen.add(r.id);
  }
  localStorage.setItem(key, JSON.stringify([...seen]));
  return fresh.length;
}
