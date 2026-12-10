import type { Customer, Order, Settings } from './types';
import { longDate, parseISO, today, toISO, ugx, waNumber } from './format';
import { balance, paid } from './calc';
import { receiptText } from './receipt';

/** wa.me link with a prefilled message (opens WhatsApp on phone or WhatsApp Web) */
export const waUrl = (phone: string, text: string) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;

const firstName = (n: string) => n.replace(/^(dr|mr|mrs|ms|miss)\.?\s+/i, '').trim().split(/\s+/)[0] || n;

/** whole days from `from` until the next birthday (0 = today), or undefined when no valid birthday is set */
export function daysToBirthday(birthday: string | undefined, from: string = today()): number | undefined {
  if (!birthday || !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return undefined;
  const f = parseISO(from);
  const [, m, d] = birthday.split('-').map(Number);
  let next = new Date(f.getFullYear(), m - 1, d);
  if (next < f) next = new Date(f.getFullYear() + 1, m - 1, d);
  return Math.round((parseISO(toISO(next)).getTime() - f.getTime()) / 86400000);
}

export function birthdayOfferText(c: Customer, s: Settings) {
  const fav = (c.favouriteFlavors || '').split(',')[0].trim();
  const days = daysToBirthday(c.birthday);
  const when = days === 0 ? 'today' : days !== undefined && days <= 7 ? 'coming up this week' : 'coming up soon';
  return [
    `Hello ${firstName(c.name)}! 🎂`,
    `${s.businessName} here. Your birthday is ${when} - happy early birthday!`,
    fav ? `How about a special ${fav.toLowerCase()} cake to celebrate? I would love to bake it for you.` : 'How about a special cake to celebrate? I would love to bake it for you.',
    'Reply to this message with the size and the date you need, and I will reserve it for you.',
    s.phone ? `☎ ${s.phone}` : '',
  ].filter(Boolean).join('\n');
}

export type OrderMsg = 'receipt' | 'ready' | 'balance' | 'deliveryDay';
export const ORDER_MSG_LABEL: Record<OrderMsg, string> = { receipt: 'Send receipt', ready: 'Cake is ready', balance: 'Balance reminder', deliveryDay: 'Delivery-day message' };

/** one-tap WhatsApp texts for an order (English, short and friendly) */
export function orderMessage(kind: OrderMsg, o: Order, s: Settings) {
  const hi = `Hello ${firstName(o.customerName)}!`;
  const cake = `${o.productName}${o.quantity > 1 ? ' x' + o.quantity : ''}`;
  const sign = s.phone ? `\n☎ ${s.phone}` : '';
  const bal = balance(o);
  switch (kind) {
    case 'receipt': return receiptText(o, s);
    case 'ready':
      return `${hi} 🎂 Your ${cake} is ready. ${o.fulfilment === 'Delivery' ? `We will bring it on ${longDate(o.deliveryDate)}${o.deliveryTime ? ' at ' + o.deliveryTime : ''}.` : `You can collect it on ${longDate(o.deliveryDate)}${o.deliveryTime ? ' from ' + o.deliveryTime : ''}.`}${bal > 0 ? ` Balance to pay: ${ugx(bal)}.` : ''}\nThank you for choosing ${s.businessName}!${sign}`;
    case 'balance':
      return bal > 0
        ? `${hi} A gentle reminder from ${s.businessName}: the balance for your ${cake} is ${ugx(bal)} (total ${ugx(o.totalPrice)}, paid ${ugx(paid(o))}). Please pay when you can - thank you! 🙏${sign}`
        : `${hi} Your ${cake} is fully paid. Thank you! 🙏${sign}`;
    case 'deliveryDay':
      return `${hi} Today is the day! 🎉 Your ${cake} will be ${o.fulfilment === 'Delivery' ? 'delivered' : 'ready for collection'}${o.deliveryTime ? ' at ' + o.deliveryTime : ' today'}${o.address && o.fulfilment === 'Delivery' ? ` to ${o.address}` : ''}.${bal > 0 ? ` Balance due on ${o.fulfilment === 'Delivery' ? 'delivery' : 'collection'}: ${ugx(bal)}.` : ''}\nPlease keep your phone nearby.${sign}`;
  }
}

/** balance reminder covering all of a customer's unpaid orders */
export function customerBalanceText(c: Customer, owed: number, count: number, s: Settings) {
  return `Hello ${firstName(c.name)}! A gentle reminder from ${s.businessName}: you have ${count} order${count === 1 ? '' : 's'} with a balance of ${ugx(owed)}. Please pay when you can - thank you! 🙏${s.phone ? '\n☎ ' + s.phone : ''}`;
}
