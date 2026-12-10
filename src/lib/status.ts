import type { Order, Settings, StatusDef } from './types';

/** Stable keys. Behaviour (stock, money, planner) is tied to these, never to display names. */
export const S_PENDING = 'pending';
export const S_CONFIRMED = 'confirmed';
export const S_PREPARING = 'preparing';
export const S_READY = 'ready';
export const S_DELIVERED = 'delivered';
export const S_CANCELLED = 'cancelled';

export const defaultStatuses = (): StatusDef[] => [
  { key: S_PENDING, name: 'Pending', builtin: true },
  { key: S_CONFIRMED, name: 'Confirmed', builtin: true },
  { key: S_PREPARING, name: 'In preparation', builtin: true },
  { key: S_READY, name: 'Ready', builtin: true },
  { key: S_DELIVERED, name: 'Delivered', builtin: true },
  { key: S_CANCELLED, name: 'Cancelled', builtin: true },
];

export const statusName = (s: Settings, key: string) => s.orderStatuses.find((x) => x.key === key)?.name ?? key;
/** statuses to offer in pickers: visible ones, plus `keep` (e.g. an order's current status) even if hidden */
export const pickerStatuses = (s: Settings, keep?: string) => s.orderStatuses.filter((x) => !x.hidden || x.key === keep);

export const slugKey = (name: string, taken: string[]) => {
  const base = 'c-' + (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'status');
  let k = base, n = 2;
  while (taken.includes(k)) k = `${base}-${n++}`;
  return k;
};

/** Make `statuses` valid (defaults present) and map any old name-string statuses on orders to keys. Mutates `orders`. */
export function migrateStatuses(statuses: StatusDef[] | undefined, orders: Pick<Order, 'status'>[]): StatusDef[] {
  const list = (statuses && statuses.length ? statuses : []).map((x) => ({ ...x }));
  for (const d of defaultStatuses()) if (!list.some((x) => x.key === d.key)) list.push(d);
  for (const o of orders) {
    const raw = String(o.status ?? '');
    if (list.some((x) => x.key === raw)) continue;
    const byName = list.find((x) => x.name.toLowerCase() === raw.toLowerCase());
    if (byName) { o.status = byName.key; continue; }
    const key = slugKey(raw, list.map((x) => x.key));
    list.push({ key, name: raw || 'Pending' });
    o.status = key;
  }
  return list;
}
