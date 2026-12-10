import { Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { recipeCost } from '../lib/calc';
import { uid, ugx } from '../lib/format';
import type { PriceItem } from '../lib/types';

/** Editable cake price list (product / size / flavour -> price each). Shows cost vs price when a recipe matches. */
export function PriceListEditor() {
  const { db, upsert, remove } = useStore();
  const list = db.priceList;
  const patch = (p: PriceItem, x: Partial<PriceItem>) => upsert('priceList', { ...p, ...x });
  const fromRecipes = () => {
    for (const r of db.recipes) if (!list.some((p) => p.product.toLowerCase() === r.name.toLowerCase())) upsert('priceList', { id: uid('prc'), product: r.name, size: '', flavor: '', price: r.sellingPrice });
  };
  return (
    <div className="grid gap-3">
      <p className="text-muted">When you type a cake, size and flavour on a new order, the price is filled in from here. Leave size or flavour empty to mean "any".</p>
      {list.length === 0 && <p className="text-muted">No prices yet. Add one below, or copy them from your recipes.</p>}
      <ul className="grid gap-3">
        {list.map((p, i) => {
          const r = db.recipes.find((x) => x.name.toLowerCase() === p.product.toLowerCase());
          const c = r ? recipeCost(r, db.inventory, db.settings) : null;
          const profit = c ? p.price - c.total : 0;
          return (
            <li key={p.id} className="card !p-3 grid gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] items-end">
              <label className="grid gap-1"><span className="label">Cake {i + 1}</span><input className="input" list="price-products" value={p.product} onChange={(e) => patch(p, { product: e.target.value })} /></label>
              <label className="grid gap-1"><span className="label">Size</span><input className="input" value={p.size} placeholder="any" onChange={(e) => patch(p, { size: e.target.value })} /></label>
              <label className="grid gap-1"><span className="label">Flavour</span><input className="input" value={p.flavor} placeholder="any" onChange={(e) => patch(p, { flavor: e.target.value })} /></label>
              <label className="grid gap-1"><span className="label">Price (UGX)</span><input className="input" type="number" inputMode="numeric" min={0} value={p.price || ''} onChange={(e) => patch(p, { price: Number(e.target.value) || 0 })} /></label>
              <button className="btn btn-ghost !px-2" aria-label={`Delete price for ${p.product}`} onClick={() => remove('priceList', p.id)}><Trash2 size={18} /></button>
              {c && <p className={`sm:col-span-5 text-sm font-semibold ${profit >= 0 ? 'text-okink' : 'text-warnink'}`}>Costs you {ugx(c.total)} · {profit >= 0 ? 'profit' : 'loss'} {ugx(Math.abs(profit))} each{p.price > 0 ? ` (${Math.round((profit / p.price) * 100)}%)` : ''}</p>}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={() => upsert('priceList', { id: uid('prc'), product: '', size: '', flavor: '', price: 0 })}><Plus size={20} /> Add a price</button>
        <button className="btn" onClick={fromRecipes} disabled={!db.recipes.length}>Copy prices from my recipes</button>
      </div>
      <datalist id="price-products">{db.recipes.map((r) => <option key={r.id} value={r.name} />)}</datalist>
    </div>
  );
}
