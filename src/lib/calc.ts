import type { DB, InventoryItem, Order, Recipe, Settings } from './types';
import { S_CANCELLED, S_DELIVERED } from './status';
import { addDays, daysBetween, monthKey, today } from './format';

export const paid = (o: Order) => o.payments.reduce((s, p) => s + p.amount, 0);
export const balance = (o: Order) => Math.max(0, o.totalPrice - paid(o));
export const isOpen = (o: Order) => o.status !== S_DELIVERED && o.status !== S_CANCELLED;
export const isOverdue = (o: Order) => o.status !== S_CANCELLED && balance(o) > 0 && (o.status === S_DELIVERED ? true : o.deliveryDate < today());
export const lowStock = (i: InventoryItem) => i.quantity <= i.minThreshold;

export function recipeCost(r: Recipe, inv: InventoryItem[], s: Settings) {
  const ingredients = r.lines.reduce((sum, l) => {
    const it = inv.find((i) => i.id === l.itemId);
    return sum + (it ? it.unitCost * l.qty : 0);
  }, 0);
  const labour = (r.laborMinutes / 60) * s.labourRatePerHour;
  const overhead = r.overheadUGX ?? s.overheadPerCake;
  const total = ingredients + labour + overhead;
  const markup = r.markupPercent ?? s.defaultMarkup;
  const suggested = roundPrice(total * (1 + markup / 100));
  const profit = r.sellingPrice - total;
  const margin = r.sellingPrice > 0 ? (profit / r.sellingPrice) * 100 : 0;
  return { ingredients, labour, overhead, total, markup, suggested, profit, margin };
}
export const roundPrice = (n: number) => Math.round(n / 1000) * 1000;

export function findRecipe(db: DB, o: Pick<Order, 'recipeId' | 'productName'>) {
  if (o.recipeId) {
    const r = db.recipes.find((x) => x.id === o.recipeId);
    if (r) return r;
  }
  const n = o.productName.trim().toLowerCase();
  return db.recipes.find((r) => r.name.toLowerCase() === n);
}

/** price-list lookup: product must match; size/flavour entries beat "any" entries. Returns the price of ONE cake. */
export function findPrice(db: DB, o: { productName?: string; size?: string; flavor?: string }) {
  const norm = (s?: string) => (s || '').trim().toLowerCase();
  const prod = norm(o.productName);
  if (!prod) return undefined;
  let best: { score: number; price: number } | undefined;
  for (const p of db.priceList) {
    if (norm(p.product) !== prod || !(p.price > 0)) continue;
    let score = 0;
    for (const [want, have] of [[norm(o.size), norm(p.size)], [norm(o.flavor), norm(p.flavor)]]) {
      if (!have) continue;
      if (want && (want.includes(have) || have.includes(want))) score += 2;
      else score = -100;
    }
    if (score >= 0 && (!best || score > best.score)) best = { score, price: p.price };
  }
  return best?.price;
}

export type Period = 'month' | 'lastMonth' | 'all';
export function inPeriod(date: string, p: Period) {
  if (p === 'all') return true;
  const cur = monthKey(today());
  if (p === 'month') return monthKey(date) === cur;
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return monthKey(date) === `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Money model (kept explicit so received cash is never mistaken for profit):
 *  - sales       = value of orders that are not cancelled (by order date)
 *  - received    = payments actually collected (by payment date)
 *  - outstanding = still owed on non-cancelled orders
 *  - earned      = value of orders already Delivered (by delivery date)
 *  - profit      = earned - expenses
 *  - cash        = received - expenses
 */
export function finance(db: DB, p: Period) {
  const live = db.orders.filter((o) => o.status !== S_CANCELLED);
  const sales = live.filter((o) => inPeriod(o.orderDate, p)).reduce((s, o) => s + o.totalPrice, 0);
  const received = db.orders.flatMap((o) => o.payments).filter((x) => inPeriod(x.date, p)).reduce((s, x) => s + x.amount, 0);
  const earned = live.filter((o) => o.status === S_DELIVERED && inPeriod(o.deliveryDate, p)).reduce((s, o) => s + o.totalPrice, 0);
  const expenses = db.expenses.filter((e) => inPeriod(e.date, p)).reduce((s, e) => s + e.amount, 0);
  const outstanding = live.reduce((s, o) => s + balance(o), 0);
  return { sales, received, earned, expenses, outstanding, profit: earned - expenses, cash: received - expenses };
}

export function stockNeeds(db: DB, orders: Order[]) {
  const need = new Map<string, number>();
  for (const o of orders) {
    const r = findRecipe(db, o);
    if (!r) continue;
    for (const l of r.lines) need.set(l.itemId, (need.get(l.itemId) || 0) + l.qty * o.quantity);
  }
  return [...need.entries()].map(([itemId, qty]) => {
    const item = db.inventory.find((i) => i.id === itemId);
    return { itemId, name: item?.name || '?', unit: item?.unit || '', need: qty, have: item?.quantity || 0, short: Math.max(0, qty - (item?.quantity || 0)) };
  });
}

export function upcomingOrders(db: DB, days = 7) {
  const t = today();
  const end = addDays(t, days);
  return db.orders.filter((o) => isOpen(o) && o.deliveryDate >= t && o.deliveryDate <= end).sort(byDelivery);
}
export const byDelivery = (a: Order, b: Order) => (a.deliveryDate + (a.deliveryTime || '')).localeCompare(b.deliveryDate + (b.deliveryTime || ''));
export const daysUntil = (iso: string) => daysBetween(today(), iso);
