import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { niceDate, ugx } from '../lib/format';
import { statusName } from '../lib/status';

interface Hit { key: string; group: string; title: string; sub: string; run: () => void }

export function SearchBox({ compact }: { compact?: boolean }) {
  const { db } = useStore();
  const ui = useUI();
  const [q, setQ] = useState('');
  const [focus, setFocus] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setFocus(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const m = (...v: (string | undefined)[]) => v.some((x) => x && x.toLowerCase().includes(s));
    const done = () => { setQ(''); setFocus(false); ui.setSearchOpen(false); };
    const out: Hit[] = [];
    db.orders.filter((o) => m(o.customerName, o.productName, o.phone, o.id, o.flavor)).slice(0, 5).forEach((o) =>
      out.push({ key: o.id, group: 'Orders', title: `${o.customerName} - ${o.productName}`, sub: `${niceDate(o.deliveryDate)} · ${statusName(db.settings, o.status)}`, run: () => { done(); ui.open({ kind: 'order', id: o.id }); } }));
    db.customers.filter((c) => m(c.name, c.phone, c.notes)).slice(0, 4).forEach((c) =>
      out.push({ key: c.id, group: 'Customers', title: c.name, sub: c.phone, run: () => { done(); ui.open({ kind: 'customer', id: c.id }); } }));
    db.recipes.filter((r) => m(r.name, r.category)).slice(0, 3).forEach((r) =>
      out.push({ key: r.id, group: 'Recipes', title: r.name, sub: `${ugx(r.sellingPrice)}`, run: () => { done(); ui.go('inventory', 'recipes'); } }));
    db.inventory.filter((i) => m(i.name, i.category)).slice(0, 4).forEach((i) =>
      out.push({ key: i.id, group: 'Ingredients & supplies', title: i.name, sub: `${i.quantity} ${i.unit} in stock`, run: () => { done(); ui.go('inventory'); } }));
    db.expenses.filter((e) => m(e.description, e.category)).slice(0, 3).forEach((e) =>
      out.push({ key: e.id, group: 'Money out', title: e.description, sub: `${ugx(e.amount)} · ${niceDate(e.date)}`, run: () => { done(); ui.go('finances', 'expenses'); } }));
    db.orders.flatMap((o) => o.payments.map((p) => ({ o, p }))).filter(({ o, p }) => m(p.note, o.customerName) && s.length > 2).slice(0, 3).forEach(({ o, p }) =>
      out.push({ key: p.id, group: 'Money in', title: `${o.customerName}: ${ugx(p.amount)}`, sub: `${p.note || 'Payment'} · ${niceDate(p.date)}`, run: () => { done(); ui.open({ kind: 'order', id: o.id }); } }));
    return out;
  }, [q, db, ui]);

  return (
    <div ref={box} className="relative w-full">
      <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
      <input
        className="input !pl-10 !pr-10" type="search" aria-label="Search everything" placeholder={compact ? 'Search…' : 'Search customers, orders, recipes…'}
        value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' && hits[0]) hits[0].run(); if (e.key === 'Escape') { setQ(''); setFocus(false); } }}
      />
      {q && <button className="absolute right-1 top-1/2 -translate-y-1/2 btn btn-ghost !min-h-10 !px-2" aria-label="Clear search" onClick={() => setQ('')}><X size={18} /></button>}
      {focus && q.trim().length >= 2 && (
        <div className="absolute z-40 left-0 right-0 mt-1 card !p-2 max-h-[60dvh] overflow-y-auto shadow-none border-2">
          {hits.length === 0 && <p className="p-3 text-muted">Nothing found for “{q}”.</p>}
          {hits.map((h, i) => (
            <div key={h.key + h.group}>
              {(i === 0 || hits[i - 1].group !== h.group) && <div className="px-3 pt-2 text-xs font-bold uppercase text-muted">{h.group}</div>}
              <button className="w-full text-left rounded-xl px-3 py-2 hover:bg-surface2 min-h-12" onClick={h.run}>
                <span className="font-semibold block">{h.title}</span>
                <span className="text-sm text-muted">{h.sub}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
