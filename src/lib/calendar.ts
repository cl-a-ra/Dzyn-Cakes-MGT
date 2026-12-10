import type { DB, Order } from './types';
import { addDays, parseISO } from './format';
import { findRecipe } from './calc';

export interface PlanTask {
  id: string;
  kind: 'bake' | 'deliver';
  date: string;
  time?: string;
  title: string;
  detail: string;
  orderId: string;
}

/** Bake the day before delivery (wedding / multi-tier: two days before). Deliveries on the day. */
export function buildTasks(db: DB, orders: Order[]): PlanTask[] {
  const out: PlanTask[] = [];
  for (const o of orders) {
    if (o.status === 'Cancelled' || o.status === 'Delivered') continue;
    const lead = /wedding|tier/i.test(o.productName + o.size) ? 2 : 1;
    const bakeDate = o.status === 'Ready' ? o.deliveryDate : addDays(o.deliveryDate, -lead);
    const r = findRecipe(db, o);
    if (o.status !== 'Ready') {
      out.push({
        id: `bake-${o.id}`, kind: 'bake', date: bakeDate, time: '08:00',
        title: `Bake: ${o.quantity > 1 ? o.quantity + ' x ' : ''}${o.productName}`,
        detail: `${o.customerName}${o.flavor ? ' · ' + o.flavor : ''}${o.size ? ' · ' + o.size : ''}${o.customization ? ' · ' + o.customization : ''}${r ? '' : ' (no recipe linked)'}`,
        orderId: o.id,
      });
    }
    out.push({
      id: `deliver-${o.id}`, kind: 'deliver', date: o.deliveryDate, time: o.deliveryTime,
      title: `${o.fulfilment === 'Delivery' ? 'Deliver' : 'Collection'}: ${o.productName}`,
      detail: `${o.customerName}${o.address ? ' · ' + o.address : ''}${o.phone ? ' · ' + o.phone : ''}`, orderId: o.id,
    });
  }
  return out.sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
}

const stamp = (date: string, time = '09:00') => `${date.replace(/-/g, '')}T${time.replace(':', '')}00`;
const endStamp = (date: string, time = '09:00', mins = 60) => {
  const d = parseISO(date);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h, m + mins);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}00`;
};
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

export function toICS(tasks: PlanTask[], bizName: string) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${bizName}//Production Planner//EN`, 'CALSCALE:GREGORIAN'];
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  for (const t of tasks) {
    lines.push(
      'BEGIN:VEVENT', `UID:${t.id}@dzyn-cakes`, `DTSTAMP:${now}`,
      `DTSTART:${stamp(t.date, t.time)}`, `DTEND:${endStamp(t.date, t.time, t.kind === 'bake' ? 180 : 60)}`,
      `SUMMARY:${esc(t.title)}`, `DESCRIPTION:${esc(t.detail)}`,
      'BEGIN:VALARM', 'TRIGGER:-PT60M', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t.title)}`, 'END:VALARM', 'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function googleCalendarLink(t: PlanTask) {
  const q = new URLSearchParams({
    action: 'TEMPLATE', text: t.title, details: t.detail,
    dates: `${stamp(t.date, t.time)}/${endStamp(t.date, t.time, t.kind === 'bake' ? 180 : 60)}`,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
