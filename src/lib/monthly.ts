import type { DB } from './types';
import { balance } from './calc';
import { monthKey, today } from './format';
import { S_CANCELLED, S_DELIVERED } from './status';

/** Numbers for one calendar month (key "YYYY-MM"), using the same money model as Finances. */
export function monthlySummary(db: DB, key: string) {
  const live = db.orders.filter((o) => o.status !== S_CANCELLED);
  const booked = live.filter((o) => monthKey(o.orderDate) === key);
  const delivered = live.filter((o) => o.status === S_DELIVERED && monthKey(o.deliveryDate) === key);
  const revenue = booked.reduce((s, o) => s + o.totalPrice, 0);
  const deliveredSales = delivered.reduce((s, o) => s + o.totalPrice, 0);
  const payments = db.orders.flatMap((o) => o.payments.map((p) => ({ ...p, order: o }))).filter((p) => monthKey(p.date) === key);
  const received = payments.reduce((s, p) => s + p.amount, 0);
  // deposits = money taken before the cake was delivered
  const deposits = payments.filter((p) => p.order.status !== S_DELIVERED).reduce((s, p) => s + p.amount, 0);
  const exp = db.expenses.filter((e) => monthKey(e.date) === key);
  const expenses = exp.reduce((s, e) => s + e.amount, 0);
  const byCat = new Map<string, number>();
  for (const e of exp) byCat.set(e.category, (byCat.get(e.category) || 0) + e.amount);
  const outstanding = booked.reduce((s, o) => s + balance(o), 0);
  const products = new Map<string, { count: number; revenue: number }>();
  for (const o of booked) {
    const e = products.get(o.productName) || { count: 0, revenue: 0 };
    e.count += o.quantity; e.revenue += o.totalPrice;
    products.set(o.productName, e);
  }
  return {
    key, orders: booked.length, revenue, deliveredSales, received, deposits, expenses, outstanding,
    profit: deliveredSales - expenses, cash: received - expenses,
    expensesByCategory: [...byCat.entries()].sort((a, b) => b[1] - a[1]),
    bestSellers: [...products.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.count - a.count).slice(0, 5),
  };
}

/** months that have any data, newest first, always including the current month */
export function monthsWithData(db: DB): string[] {
  const s = new Set<string>([monthKey(today())]);
  for (const o of db.orders) { s.add(monthKey(o.orderDate)); for (const p of o.payments) s.add(monthKey(p.date)); }
  for (const e of db.expenses) s.add(monthKey(e.date));
  return [...s].sort().reverse();
}
