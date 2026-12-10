import { APP_NAME } from '../brand';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Customer, DB, Expense, InventoryItem, Order, OrderStatus, TrashKind } from '../types';
import { repo } from './localRepository';
import { emptyDB, seedDB, defaultSettings } from '../seed';
import { findRecipe } from '../calc';
import { today, uid } from '../format';
import { migrateStatuses, S_CANCELLED, S_PREPARING, statusName } from '../status';

type Collection = 'orders' | 'customers' | 'inventory' | 'recipes' | 'expenses' | 'suppliers' | 'equipment' | 'todos' | 'gallery' | 'documents' | 'priceList';
const KIND_TO_KEY: Record<TrashKind, Collection> = {
  order: 'orders', customer: 'customers', inventory: 'inventory', recipe: 'recipes', expense: 'expenses',
  supplier: 'suppliers', equipment: 'equipment', gallery: 'gallery', document: 'documents',
};

export interface StatusResult { ok: boolean; message: string; deducted?: boolean }

export interface Store {
  db: DB;
  ready: boolean;
  addOrder(o: Partial<Order> & { customerName: string; productName: string }): Order;
  updateOrder(id: string, patch: Partial<Order>): void;
  setStatus(id: string, status: OrderStatus): StatusResult;
  addPayment(orderId: string, amount: number, note?: string): void;
  addExpense(e: Omit<Expense, 'id'>): void;
  restock(itemId: string, qty: number, cost?: number, supplierId?: string): void;
  upsert<K extends Collection>(key: K, item: DB[K][number]): void;
  remove(key: Collection, id: string): string | undefined;
  restore(trashId: string): void;
  purgeTrash(trashId?: string): void;
  updateSettings(patch: Partial<DB['settings']>): void;
  log(text: string): void;
  toggleTick(key: string): void;
  clearSample(): void;
  loadSample(): void;
  replaceAll(db: DB): void;
  snapshot(): Promise<void>;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
};

/** fill gaps so older exports / snapshots still load */
export function normalise(raw: Partial<DB>): DB {
  const base = emptyDB();
  const db = { ...base, ...raw, settings: { ...defaultSettings(), ...(raw.settings || {}), notify: { ...defaultSettings().notify, ...(raw.settings?.notify || {}) } } } as DB;
  // the old built-in default business name becomes the new product name (any other name the user set is kept)
  if (db.settings.businessName === 'Dzyn Cakes') db.settings.businessName = APP_NAME;
  db.ticks = db.ticks || [];
  db.priceList = db.priceList || [];
  db.orders = (db.orders || []).map((o) => ({ ...o, payments: o.payments || [] }));
  // statuses: old data/backups stored display names; map them to stable keys (unknown names become custom statuses)
  const trashed = (db.trash || []).filter((t) => t.kind === 'order').map((t) => t.data as Order);
  db.settings.orderStatuses = migrateStatuses(raw.settings?.orderStatuses, [...db.orders, ...trashed]);
  return db;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<DB>(emptyDB);
  const [ready, setReady] = useState(false);
  const ref = useRef<DB>(db);
  const dirty = useRef(false);

  useEffect(() => {
    (async () => {
      let loaded = await repo.load();
      if (!loaded) {
        loaded = seedDB();
        await repo.save(loaded);
      }
      const n = normalise(loaded);
      ref.current = n;
      setDb(n);
      setReady(true);
      // automatic local snapshot at most once a day
      const last = localStorage.getItem('dzyn-last-snapshot');
      if (last !== today()) {
        repo.saveSnapshot(n).then(() => localStorage.setItem('dzyn-last-snapshot', today())).catch(() => {});
      }
    })();
  }, []);

  // debounced persistence
  useEffect(() => {
    if (!ready || !dirty.current) return;
    const t = setTimeout(() => { repo.save(db).catch(() => {}); dirty.current = false; }, 250);
    return () => clearTimeout(t);
  }, [db, ready]);

  useEffect(() => {
    const flush = () => { if (dirty.current) repo.save(ref.current).catch(() => {}); };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  const commit = useCallback((fn: (d: DB) => void) => {
    const next = structuredClone(ref.current);
    fn(next);
    ref.current = next;
    dirty.current = true;
    setDb(next);
  }, []);

  const log = useCallback((text: string) => commit((d) => { d.activity = [{ id: uid('act'), at: new Date().toISOString(), text }, ...d.activity].slice(0, 80); }), [commit]);

  const toggleTick = useCallback((key: string) => commit((d) => { d.ticks = d.ticks.includes(key) ? d.ticks.filter((k) => k !== key) : [...d.ticks, key].slice(-300); }), [commit]);

  const store = useMemo<Store>(() => {
    const ensureCustomer = (d: DB, o: Order) => {
      const phone = o.phone.replace(/\s/g, '');
      let c: Customer | undefined = d.customers.find((x) => (phone && x.phone.replace(/\s/g, '') === phone) || x.name.toLowerCase() === o.customerName.toLowerCase());
      if (!c) {
        c = { id: uid('cus'), name: o.customerName, phone: o.phone, address: o.address || '', notes: '' };
        d.customers.unshift(c);
      }
      o.customerId = c.id;
    };

    return {
      db, ready,
      addOrder(p) {
        const o: Order = {
          id: `ORD-${Date.now().toString().slice(-6)}`,
          customerName: p.customerName, phone: p.phone || '', productName: p.productName, category: p.category || 'Other',
          recipeId: p.recipeId, size: p.size || '', flavor: p.flavor || '', quantity: p.quantity || 1, customization: p.customization || '',
          orderDate: p.orderDate || today(), deliveryDate: p.deliveryDate || today(), deliveryTime: p.deliveryTime, fulfilment: p.fulfilment || 'Delivery',
          address: p.address, totalPrice: Number(p.totalPrice) || 0, payments: p.payments || [], status: p.status || 'pending', createdAt: new Date().toISOString(),
        };
        commit((d) => {
          ensureCustomer(d, o);
          d.orders.unshift(o);
          d.activity = [{ id: uid('act'), at: o.createdAt, text: `New order for ${o.customerName}: ${o.productName}` }, ...d.activity].slice(0, 80);
        });
        return o;
      },
      updateOrder(id, patch) {
        commit((d) => {
          const i = d.orders.findIndex((x) => x.id === id);
          if (i >= 0) d.orders[i] = { ...d.orders[i], ...patch };
        });
      },
      setStatus(id, status) {
        const cur = ref.current.orders.find((x) => x.id === id);
        if (!cur) return { ok: false, message: 'Order not found' };
        const label = statusName(ref.current.settings, status);
        let msg = `${cur.customerName}'s order is now ${label}`;
        let deducted = false;
        commit((d) => {
          const o = d.orders.find((x) => x.id === id)!;
          o.status = status;
          // Stock rules are tied to stable status keys. The stockDeducted flag makes both directions idempotent:
          //  - reaching "preparing" deducts once (and again only if the stock was returned by a cancel meanwhile);
          //  - reaching "cancelled" returns exactly what was deducted, once.
          if (status === S_PREPARING && !o.stockDeducted) {
            const r = findRecipe(d, o);
            if (r) {
              const parts: string[] = [];
              const taken: { itemId: string; qty: number }[] = [];
              for (const l of r.lines) {
                const it = d.inventory.find((i) => i.id === l.itemId);
                if (!it) continue;
                const want = l.qty * o.quantity;
                const use = Math.min(want, it.quantity);
                it.quantity = Math.round((it.quantity - use) * 1000) / 1000;
                taken.push({ itemId: it.id, qty: use });
                parts.push(`${it.name} -${Math.round(use * 100) / 100}${it.unit}`);
              }
              o.stockDeducted = true;
              o.deductedAt = new Date().toISOString();
              o.deductedItems = taken;
              deducted = true;
              msg += ` - stock updated (${parts.length} items used)`;
            } else {
              msg += ' - no recipe linked, so stock was not changed';
            }
          } else if (status === S_CANCELLED && o.stockDeducted) {
            // orders deducted before deductedItems existed (old data / samples): recompute from the recipe
            let back = o.deductedItems;
            if (!back) {
              const r = findRecipe(d, o);
              back = r ? r.lines.map((l) => ({ itemId: l.itemId, qty: l.qty * o.quantity })) : [];
            }
            const parts: string[] = [];
            for (const l of back) {
              const it = d.inventory.find((i) => i.id === l.itemId);
              if (!it || !(l.qty > 0)) continue;
              it.quantity = Math.round((it.quantity + l.qty) * 1000) / 1000;
              parts.push(`${it.name} +${Math.round(l.qty * 100) / 100}${it.unit}`);
            }
            o.stockDeducted = false;
            o.deductedItems = undefined;
            o.deductedAt = undefined;
            d.activity = [{ id: uid('act'), at: new Date().toISOString(), text: `Stock returned for cancelled order ${o.id} (${o.customerName}): ${parts.join(', ') || 'nothing to return'}` }, ...d.activity].slice(0, 80);
            msg += ` - stock put back (${parts.length} items)`;
          }
          d.activity = [{ id: uid('act'), at: new Date().toISOString(), text: `${o.customerName}: ${o.productName} → ${label}` }, ...d.activity].slice(0, 80);
        });
        return { ok: true, message: msg, deducted };
      },
      addPayment(orderId, amount, note) {
        commit((d) => {
          const o = d.orders.find((x) => x.id === orderId);
          if (!o || amount <= 0) return;
          o.payments.push({ id: uid('pay'), date: today(), amount, note });
          d.activity = [{ id: uid('act'), at: new Date().toISOString(), text: `Received UGX ${amount.toLocaleString('en-UG')} from ${o.customerName}` }, ...d.activity].slice(0, 80);
        });
      },
      addExpense(e) {
        commit((d) => {
          d.expenses.unshift({ ...e, id: uid('exp') });
          if (e.itemId && e.itemQty) {
            const it = d.inventory.find((i) => i.id === e.itemId);
            if (it) {
              it.quantity = Math.round((it.quantity + e.itemQty) * 1000) / 1000;
              if (e.itemQty > 0 && e.amount > 0) it.unitCost = Math.round(e.amount / e.itemQty);
            }
          }
          d.activity = [{ id: uid('act'), at: new Date().toISOString(), text: `Spent UGX ${e.amount.toLocaleString('en-UG')} on ${e.description || e.category}` }, ...d.activity].slice(0, 80);
        });
      },
      restock(itemId, qty, cost, supplierId) {
        commit((d) => {
          const it = d.inventory.find((i) => i.id === itemId);
          if (!it || qty <= 0) return;
          it.quantity = Math.round((it.quantity + qty) * 1000) / 1000;
          if (cost && cost > 0) {
            it.unitCost = Math.round(cost / qty);
            d.expenses.unshift({ id: uid('exp'), date: today(), category: it.category === 'Packaging' ? 'Packaging' : it.category === 'Baking supply' ? 'Baking supplies' : 'Ingredients', description: `Restock ${it.name} (${qty} ${it.unit})`, amount: cost, supplierId: supplierId || it.supplierId, itemId, itemQty: qty });
          }
          d.activity = [{ id: uid('act'), at: new Date().toISOString(), text: `Restocked ${it.name} +${qty} ${it.unit}` }, ...d.activity].slice(0, 80);
        });
      },
      upsert(key, item) {
        commit((d) => {
          const arr = d[key] as { id: string }[];
          const i = arr.findIndex((x) => x.id === (item as { id: string }).id);
          if (i >= 0) arr[i] = item as { id: string };
          else arr.unshift(item as { id: string });
        });
      },
      remove(key, id) {
        let trashId: string | undefined;
        commit((d) => {
          const arr = d[key] as { id: string; name?: string; customerName?: string; title?: string; text?: string; description?: string; caption?: string }[];
          const i = arr.findIndex((x) => x.id === id);
          if (i < 0) return;
          const [item] = arr.splice(i, 1);
          const kind = (Object.keys(KIND_TO_KEY) as TrashKind[]).find((k) => KIND_TO_KEY[k] === key);
          if (!kind) return; // todos are removed outright
          trashId = uid('trash');
          d.trash.unshift({ id: trashId, kind, label: item.name || item.customerName || item.title || item.description || item.caption || item.id, deletedAt: new Date().toISOString(), data: item });
        });
        return trashId;
      },
      restore(trashId) {
        commit((d) => {
          const t = d.trash.find((x) => x.id === trashId);
          if (!t) return;
          (d[KIND_TO_KEY[t.kind]] as unknown[]).unshift(t.data);
          d.trash = d.trash.filter((x) => x.id !== trashId);
        });
      },
      purgeTrash(trashId) {
        commit((d) => {
          const gone = trashId ? d.trash.filter((x) => x.id === trashId) : d.trash;
          for (const t of gone) if (t.kind === 'gallery' || t.kind === 'document') repo.deleteBlob((t.data as { id: string }).id).catch(() => {});
          d.trash = trashId ? d.trash.filter((x) => x.id !== trashId) : [];
        });
      },
      updateSettings(patch) { commit((d) => { d.settings = { ...d.settings, ...patch }; }); },
      log, toggleTick,
      clearSample() {
        commit((d) => {
          const keep = <T extends { sample?: boolean }>(a: T[]) => a.filter((x) => !x.sample);
          d.orders = keep(d.orders); d.customers = keep(d.customers); d.inventory = keep(d.inventory); d.recipes = keep(d.recipes);
          d.expenses = keep(d.expenses); d.suppliers = keep(d.suppliers); d.equipment = keep(d.equipment); d.todos = keep(d.todos); d.priceList = keep(d.priceList);
          d.activity = [];
        });
      },
      loadSample() {
        const s = seedDB();
        commit((d) => {
          const keys: Collection[] = ['orders', 'customers', 'inventory', 'recipes', 'expenses', 'suppliers', 'equipment', 'todos', 'priceList'];
          for (const k of keys) {
            const have = new Set((d[k] as { id: string }[]).map((x) => x.id));
            (d[k] as { id: string }[]).push(...(s[k] as { id: string }[]).filter((x) => !have.has(x.id)));
          }
        });
      },
      replaceAll(n) {
        const norm = normalise(n);
        ref.current = norm;
        dirty.current = true;
        setDb(norm);
      },
      async snapshot() { await repo.saveSnapshot(ref.current); },
    };
  }, [db, ready, commit, log, toggleTick]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export type { InventoryItem };
