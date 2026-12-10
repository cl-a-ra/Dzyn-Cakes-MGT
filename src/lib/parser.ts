import type { DB, Order } from './types';
import { addDays, parseISO, toISO, today } from './format';
import { findRecipe } from './calc';

export interface ParsedOrder {
  customerName: string;
  phone: string;
  productName: string;
  size: string;
  flavor: string;
  quantity: number;
  customization: string;
  deliveryDate: string;
  deliveryTime: string;
  totalPrice: number;
  depositPaid: number;
  source: 'gemini' | 'offline';
  missing: string[];
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const FLAVORS = ['red velvet', 'black forest', 'chocolate', 'vanilla', 'strawberry', 'lemon', 'fruit', 'carrot', 'marble', 'banana', 'coffee', 'orange', 'pineapple', 'butterscotch', 'oreo', 'caramel'];
const PRODUCTS: [RegExp, string][] = [
  [/wedding/i, 'Wedding cake'], [/cup\s?cakes?/i, 'Cupcakes'], [/anniversary/i, 'Anniversary cake'], [/graduation/i, 'Graduation cake'],
  [/baby\s?shower/i, 'Baby shower cake'], [/birthday|b['’]?day|bday/i, 'Birthday cake'], [/cake/i, 'Cake'],
];

function parseAmount(raw: string): number {
  const m = raw.toLowerCase().replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k|m|million)?/);
  if (!m) return 0;
  let n = parseFloat(m[1]);
  if (m[2] === 'k') n *= 1000;
  else if (m[2] === 'm' || m[2] === 'million') n *= 1_000_000;
  return Math.round(n);
}

function findDate(text: string): string {
  const t = text.toLowerCase();
  const now = today();
  if (/\bday after tomorrow\b/.test(t)) return addDays(now, 2);
  if (/\btomorrow\b/.test(t)) return addDays(now, 1);
  if (/\b(today|tonight)\b/.test(t)) return now;
  let m = t.match(/\b(20\d\d)-(\d{1,2})-(\d{1,2})\b/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  const monthRe = MONTHS.join('|');
  m = t.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s*)?(${monthRe})[a-z]*\\b`));
  let day: number | undefined, mon: number | undefined;
  if (m) { day = +m[1]; mon = MONTHS.indexOf(m[2]); }
  else {
    m = t.match(new RegExp(`\\b(${monthRe})[a-z]*\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b`));
    if (m) { day = +m[2]; mon = MONTHS.indexOf(m[1]); }
  }
  if (day === undefined) {
    m = t.match(/\b(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?\b/);
    if (m && +m[1] <= 31 && +m[2] <= 12) { day = +m[1]; mon = +m[2] - 1; }
  }
  if (day !== undefined && mon !== undefined && mon >= 0) {
    const base = parseISO(now);
    let d = new Date(base.getFullYear(), mon, day);
    if (toISO(d) < now) d = new Date(base.getFullYear() + 1, mon, day);
    return toISO(d);
  }
  m = t.match(new RegExp(`\\b(next\\s+)?(${DAYS.join('|')})\\b`));
  if (m) {
    const target = DAYS.indexOf(m[2]);
    const cur = parseISO(now).getDay();
    let diff = (target - cur + 7) % 7;
    if (diff === 0) diff = 7;
    return addDays(now, diff);
  }
  return '';
}

function findTime(text: string): string {
  const m = text.toLowerCase().match(/\b(?:at|by|before|around)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/);
  if (m) {
    let h = +m[1];
    if (m[3] === 'pm' && h < 12) h += 12;
    if (m[3] === 'am' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m[2] || '00'}`;
  }
  const m24 = text.match(/\b(?:at|by)\s*([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (m24) return `${m24[1].padStart(2, '0')}:${m24[2]}`;
  const part = text.toLowerCase().match(/\b(?:in the|this|tomorrow|by|on \w+)\s+(morning|afternoon|evening)\b/);
  if (part) return part[1] === 'morning' ? '09:00' : part[1] === 'afternoon' ? '14:00' : '17:00';
  return '';
}

/** Rule-based parser: works with no internet and no API key. */
export function parseOrderOffline(raw: string, db?: DB): ParsedOrder {
  const text = raw.replace(/\r/g, '').trim();
  const lower = text.toLowerCase();

  // phone
  let phone = '';
  const pm = text.match(/(?:\+?256|0)[\s-]?7\d{2}[\s-]?\d{3}[\s-]?\d{3}/);
  if (pm) phone = pm[0].replace(/[\s-]/g, '').replace(/^256/, '+256').replace(/^0/, '+256');
  else {
    const any = text.match(/\+?\d[\d\s-]{8,13}\d/);
    if (any) phone = any[0].replace(/[\s-]/g, '');
  }

  // name
  let name = '';
  const nameRes = [
    /(?:my name is|name\s*[:\-]|this is|i am|i'm|im|it's|its)\s+((?:(?:Dr|Mr|Mrs|Ms)\.?\s+)?[A-Z][A-Za-z']+(?:\s+[A-Z][A-Za-z']+){0,2})/,
    /(?:^|\n)\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})\s*(?:here|speaking)/,
    /(?:from|for)\s+((?:(?:Dr|Mr|Mrs|Ms)\.?\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s*(?:\.|,|$)/m,
    // spoken orders: "... cake for Peter Ssemakula 0772 445566 tomorrow"
    /(?:from|for)\s+((?:(?:Dr|Mr|Mrs|Ms)\.?\s+)?[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\s+(?=\+?\d)/,
    /(?:^|\n)\s*(?:name|customer)\s*:\s*(.+)/i,
  ];
  for (const re of nameRes) {
    const m = text.match(re);
    if (m && !/^(birthday|cake|wedding|the|a)$/i.test(m[1].trim())) { name = m[1].trim(); break; }
  }
  if (!name && db) {
    const known = db.customers.find((c) => lower.includes(c.name.toLowerCase()) || (phone && c.phone.replace(/\s/g, '') === phone));
    if (known) name = known.name;
  }

  // product (prefer a known recipe name)
  let product = '';
  let recipeName = '';
  if (db) {
    for (const r of db.recipes) {
      const key = r.name.toLowerCase().replace(/\(.*?\)/g, '').trim();
      if (key && lower.includes(key)) { recipeName = r.name; break; }
    }
  }
  for (const [re, label] of PRODUCTS) if (re.test(text)) { product = label; break; }
  if (recipeName) product = recipeName;

  // size
  let size = '';
  const sm = lower.match(/(\d+(?:\.\d+)?)\s*(?:inch(?:es)?|in\b|")/) || null;
  const tier = lower.match(/(\d+|one|two|three|four)\s*[- ]?tier/);
  const kg = lower.match(/(\d+(?:\.\d+)?)\s*(?:kgs?|kilos?)\b/);
  const parts: string[] = [];
  if (sm) parts.push(`${sm[1]} inch`);
  if (tier) parts.push(`${tier[1]} tier`);
  if (kg) parts.push(`${kg[1]} kg`);
  const box = lower.match(/box of (\d+)/);
  if (box) parts.push(`Box of ${box[1]}`);
  size = parts.join(', ');

  // flavour
  const fl = FLAVORS.filter((f) => lower.includes(f));
  const flavor = [...new Set(fl)].slice(0, 2).map((f) => f[0].toUpperCase() + f.slice(1)).join(' & ');

  // quantity
  let quantity = 1;
  const qm = lower.match(/\b(\d+)\s*(?:x\s*)?(?:cakes?|boxes|cupcakes|pieces|pcs)\b/) || lower.match(/\b(?:x|qty|quantity)\s*[:=]?\s*(\d+)\b/);
  if (qm && +qm[1] > 0 && +qm[1] < 500) {
    if (/cupcakes/.test(qm[0]) && +qm[1] >= 12) { quantity = Math.max(1, Math.round(+qm[1] / 12)); if (!size) size = 'Box of 12'; }
    else quantity = +qm[1];
  }
  const wordQty = lower.match(/\b(two|three|four|five|six)\s+(?:cakes|boxes)/);
  if (wordQty) quantity = ['', '', 'two', 'three', 'four', 'five', 'six'].indexOf(wordQty[1]);

  // customisation: quoted text / write / message
  let customization = '';
  const q = text.match(/["“”'‘]([^"“”'‘]{3,80})["“”'’]/);
  const w = text.match(/(?:write|writing|say|saying|message|inscription|inscribe|text)\s*[:\-]?\s*(.{3,80})/i);
  if (q) customization = q[1].trim();
  else if (w) customization = w[1].split(/[.\n]/)[0].trim();
  const theme = text.match(/(?:theme|design|colou?rs?)\s*[:\-]?\s*(?:is|are|of)?\s*([^.\n]{3,60})/i);
  if (theme) customization = (customization ? customization + '; ' : '') + theme[0].trim();
  const bd = text.match(/happy\s+(?:\d+(?:st|nd|rd|th)\s+)?(?:birthday|anniversary)[^.\n,]{0,40}/i);
  if (!customization && bd) customization = bd[0].trim();

  // money
  let total = 0, deposit = 0;
  const moneyRe = /(?:ugx|ush|shs?\.?|sh)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|m|million)?(?![a-z])\s*(?:ugx|ush|shs|\/=|=)?/gi;
  const items: { amt: number; before: string; hasMark: boolean; idx: number }[] = [];
  let mm: RegExpExecArray | null;
  while ((mm = moneyRe.exec(text))) {
    const full = mm[0];
    const amt = parseAmount(`${mm[1]}${mm[2] || ''}`);
    const hasMark = /ugx|ush|shs?|\/=|k\b|m\b|million/i.test(full) || amt >= 5000;
    const digits = mm[1].replace(/,/g, '');
    if (digits.length >= 9 || (phone && phone.replace(/\D/g, '').includes(digits) && digits.length >= 6)) continue;
    if (!hasMark || amt < 1000) continue;
    items.push({ amt, before: lower.slice(Math.max(0, mm.index - 28), mm.index), hasMark, idx: mm.index });
  }
  for (const it of items) {
    if (/deposit|paid|advance|sent|balance after|part payment|momo|initial/.test(it.before) || /deposit|advance/.test(lower.slice(it.idx, it.idx + 40))) deposit = deposit || it.amt;
    else if (!total || /total|price|cost|budget|for|=/.test(it.before)) total = total && !/total|price/.test(it.before) ? total : it.amt;
  }
  if (!total && items.length) total = items.find((i) => i.amt !== deposit)?.amt || 0;
  if (deposit && total && deposit > total) [deposit, total] = [total, deposit];

  const rec = db && product ? db.recipes.find((r) => r.name === recipeName) : undefined;
  if (!total && rec) total = rec.sellingPrice;

  const deliveryDate = findDate(text);
  const deliveryTime = findTime(text);
  const missing: string[] = [];
  if (!name) missing.push('name');
  if (!phone) missing.push('phone');
  if (!product) missing.push('cake');
  if (!deliveryDate) missing.push('date');
  if (!total) missing.push('price');

  return {
    customerName: name, phone, productName: product, size, flavor, quantity, customization,
    deliveryDate, deliveryTime, totalPrice: total, depositPaid: deposit, source: 'offline', missing,
  };
}

/** Try Gemini first; on any failure (no key, offline, no server) silently use the offline parser. */
export async function parseOrder(text: string, db: DB): Promise<ParsedOrder> {
  if (navigator.onLine) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 9000);
      const res = await fetch('/api/ai/parse-whatsapp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }), signal: ctl.signal });
      clearTimeout(timer);
      if (res.ok && (res.headers.get('content-type') || '').includes('json')) {
        const d = await res.json();
        if (d && (d.customerName || d.productName)) {
          const off = parseOrderOffline(text, db); // fill any gaps Gemini left
          const out: ParsedOrder = {
            customerName: d.customerName && d.customerName !== 'Customer' ? d.customerName : off.customerName,
            phone: d.phone || off.phone, productName: d.productName || off.productName, size: d.size || off.size, flavor: d.flavor || off.flavor,
            quantity: Number(d.quantity) || off.quantity, customization: d.customization || off.customization,
            deliveryDate: d.deliveryDate || off.deliveryDate, deliveryTime: off.deliveryTime,
            totalPrice: Number(d.totalPrice) || off.totalPrice, depositPaid: Number(d.depositPaid) || off.depositPaid, source: 'gemini', missing: [],
          };
          if (!out.customerName) out.missing.push('name');
          if (!out.phone) out.missing.push('phone');
          if (!out.deliveryDate) out.missing.push('date');
          if (!out.totalPrice) out.missing.push('price');
          return out;
        }
      }
    } catch { /* fall back */ }
  }
  return parseOrderOffline(text, db);
}

export function orderFromParsed(p: ParsedOrder, db: DB): Partial<Order> {
  const r = db.recipes.find((x) => x.name === p.productName) || findRecipe(db, { productName: p.productName });
  return {
    customerName: p.customerName, phone: p.phone, productName: p.productName, recipeId: r?.id, category: r?.category || 'Other',
    size: p.size, flavor: p.flavor, quantity: p.quantity, customization: p.customization,
    deliveryDate: p.deliveryDate || addDays(today(), 2), deliveryTime: p.deliveryTime, totalPrice: p.totalPrice,
    payments: p.depositPaid ? [{ id: 'tmp', date: today(), amount: p.depositPaid, note: 'Deposit' }] : [],
  };
}
