import type { Customer, Settings } from './types';
import { parseISO, today, toISO, waNumber } from './format';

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
