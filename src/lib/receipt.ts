import type { Order, Settings } from './types';
import { balance, paid } from './calc';
import { longDate, ugx, waNumber } from './format';

export function receiptText(o: Order, s: Settings) {
  const lines = [
    `*${s.businessName}* - Receipt`,
    `Order ${o.id}`,
    `Customer: ${o.customerName}`,
    `${o.productName}${o.quantity > 1 ? ' x' + o.quantity : ''}${o.size ? ' (' + o.size + ')' : ''}${o.flavor ? ', ' + o.flavor : ''}`,
    o.customization ? `Notes: ${o.customization}` : '',
    `${o.fulfilment === 'Delivery' ? 'Delivery' : 'Collection'}: ${longDate(o.deliveryDate)}${o.deliveryTime ? ' at ' + o.deliveryTime : ''}`,
    '',
    `Total: ${ugx(o.totalPrice)}`,
    `Paid: ${ugx(paid(o))}`,
    balance(o) > 0 ? `Balance due: ${ugx(balance(o))}` : 'Fully paid - thank you!',
    '',
    `Webale nnyo! ${s.phone ? '☎ ' + s.phone : ''}`,
  ];
  return lines.filter((l, i) => l !== '' || (i > 0 && lines[i - 1] !== '')).filter((l) => l !== undefined && l !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export const waLink = (o: Order, s: Settings) => `https://wa.me/${waNumber(o.phone)}?text=${encodeURIComponent(receiptText(o, s))}`;
