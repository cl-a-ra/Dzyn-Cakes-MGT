import type { DB } from './types';
import { balance, isOverdue, lowStock, recipeCost, finance, inPeriod } from './calc';
import { monthKey, today, ugx, monthName } from './format';

export interface Insight { text: string; tone: 'ok' | 'warn' | 'info' }

export function productStats(db: DB, period: 'month' | 'all' = 'all') {
  const m = new Map<string, { name: string; count: number; revenue: number }>();
  for (const o of db.orders) {
    if (o.status === 'Cancelled') continue;
    if (period === 'month' && !inPeriod(o.orderDate, 'month')) continue;
    const e = m.get(o.productName) || { name: o.productName, count: 0, revenue: 0 };
    e.count += o.quantity;
    e.revenue += o.totalPrice;
    m.set(o.productName, e);
  }
  return [...m.values()].sort((a, b) => b.count - a.count);
}

export function categoryStats(db: DB, period: 'month' | 'all' = 'all') {
  const m = new Map<string, number>();
  for (const o of db.orders) {
    if (o.status === 'Cancelled') continue;
    if (period === 'month' && !inPeriod(o.orderDate, 'month')) continue;
    m.set(o.category, (m.get(o.category) || 0) + o.quantity);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export function monthlyRevenue(db: DB) {
  const m = new Map<string, number>();
  for (const o of db.orders) if (o.status !== 'Cancelled') m.set(monthKey(o.orderDate), (m.get(monthKey(o.orderDate)) || 0) + o.totalPrice);
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ key: k, label: monthName(k), value: v }));
}

export function monthlyOrderCounts(db: DB) {
  const m = new Map<string, number>();
  for (const o of db.orders) if (o.status !== 'Cancelled') m.set(monthKey(o.orderDate), (m.get(monthKey(o.orderDate)) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export function localInsights(db: DB): Insight[] {
  const out: Insight[] = [];
  const cat = categoryStats(db, 'month');
  if (cat.length) out.push({ text: `${cat[0][0]} were your most ordered cakes this month (${cat[0][1]}).`, tone: 'ok' });
  else {
    const all = categoryStats(db, 'all');
    if (all.length) out.push({ text: `${all[0][0]} are your most ordered cakes so far.`, tone: 'info' });
  }

  const cur = db.expenses.filter((e) => e.category === 'Ingredients' && inPeriod(e.date, 'month')).reduce((s, e) => s + e.amount, 0);
  const prev = db.expenses.filter((e) => e.category === 'Ingredients' && inPeriod(e.date, 'lastMonth')).reduce((s, e) => s + e.amount, 0);
  if (prev > 0) {
    const pct = Math.round(((cur - prev) / prev) * 100);
    if (pct > 5) out.push({ text: `Ingredient spending is up ${pct}% on last month (${ugx(cur)} vs ${ugx(prev)}).`, tone: 'warn' });
    else if (pct < -5) out.push({ text: `Ingredient spending is down ${Math.abs(pct)}% on last month. Well done!`, tone: 'ok' });
    else out.push({ text: 'Ingredient spending is about the same as last month.', tone: 'info' });
  }

  const unpaid = db.orders.filter((o) => o.status !== 'Cancelled' && balance(o) > 0);
  if (unpaid.length) {
    const sum = unpaid.reduce((s, o) => s + balance(o), 0);
    out.push({ text: `You have ${unpaid.length} unpaid order${unpaid.length > 1 ? 's' : ''} - ${ugx(sum)} still to collect.`, tone: 'warn' });
  } else out.push({ text: 'Every order is fully paid. Webale nnyo!', tone: 'ok' });

  const od = db.orders.filter(isOverdue);
  if (od.length) out.push({ text: `${od.length} order${od.length > 1 ? 's are' : ' is'} past the delivery date with money still owed. A gentle reminder call could help.`, tone: 'warn' });

  const low = db.inventory.filter(lowStock);
  if (low.length) out.push({ text: `Running low: ${low.slice(0, 4).map((i) => i.name).join(', ')}${low.length > 4 ? ` and ${low.length - 4} more` : ''}.`, tone: 'warn' });

  const costed = db.recipes.map((r) => ({ r, c: recipeCost(r, db.inventory, db.settings) })).filter((x) => x.r.sellingPrice > 0);
  if (costed.length) {
    const best = costed.sort((a, b) => b.c.margin - a.c.margin)[0];
    out.push({ text: `${best.r.name} has your highest estimated profit margin (${Math.round(best.c.margin)}%).`, tone: 'ok' });
    const worst = costed.sort((a, b) => a.c.margin - b.c.margin)[0];
    if (worst.c.margin < 20 && worst !== best) out.push({ text: `${worst.r.name} earns only ${Math.round(worst.c.margin)}% - consider a small price rise.`, tone: 'warn' });
  }

  const busy = monthlyOrderCounts(db)[0];
  if (busy) out.push({ text: `${monthName(busy[0])} was your busiest month (${busy[1]} orders).`, tone: 'info' });

  const f = finance(db, 'month');
  if (f.expenses > 0 || f.earned > 0) out.push({ text: f.profit >= 0 ? `This month you have earned ${ugx(f.earned)} from delivered cakes against ${ugx(f.expenses)} of spending - profit ${ugx(f.profit)}.` : `Spending (${ugx(f.expenses)}) is above delivered sales (${ugx(f.earned)}) so far this month.`, tone: f.profit >= 0 ? 'ok' : 'info' });
  return out;
}

export function topIngredientsByCost(db: DB) {
  return [...db.inventory].sort((a, b) => b.unitCost - a.unitCost).slice(0, 6);
}

export const _today = today;
