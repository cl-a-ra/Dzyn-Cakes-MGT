import { useState } from 'react';
import { PackagePlus, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Empty, NumberField, PageHeader, SelectField, Sheet, Tabs, TextField } from '../components/ui';
import { lowStock, recipeCost } from '../lib/calc';
import { uid, ugx } from '../lib/format';
import type { InventoryItem, Recipe } from '../lib/types';

type Tab = 'stock' | 'recipes';

export default function Inventory() {
  const { db } = useStore();
  const ui = useUI();
  const tab: Tab = ui.sub === 'recipes' ? 'recipes' : 'stock';
  return (
    <div>
      <PageHeader title="Inventory" sub="Ingredients, baking supplies, recipes and cake costing" />
      <Tabs<Tab> value={tab} onChange={(t) => ui.go('inventory', t === 'stock' ? '' : t)} tabs={[{ id: 'stock', label: `Stock (${db.inventory.length})` }, { id: 'recipes', label: `Recipes & costing (${db.recipes.length})` }]} />
      {tab === 'stock' ? <Stock /> : <Recipes />}
    </div>
  );
}

function Stock() {
  const store = useStore();
  const { db } = store;
  const ui = useUI();
  const [edit, setEdit] = useState<InventoryItem | null>(null);
  const [restock, setRestock] = useState<InventoryItem | null>(null);
  const [q, setQ] = useState('');
  const blank = (): InventoryItem => ({ id: uid('inv'), name: '', category: 'Ingredient', quantity: 0, unit: db.settings.units[0], unitCost: 0, minThreshold: 1 });
  const rows = db.inventory.filter((i) => i.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => Number(lowStock(b)) - Number(lowStock(a)) || a.name.localeCompare(b.name));
  const low = db.inventory.filter(lowStock);

  return (
    <div className="grid gap-3">
      {low.length > 0 && <div className="rounded-2xl bg-warn text-warnink border border-warnline p-3 font-semibold">⚠ {low.length} item{low.length > 1 ? 's are' : ' is'} running low: {low.map((i) => i.name).join(', ')}</div>}
      <div className="flex gap-2">
        <input className="input" type="search" aria-label="Search stock" placeholder="Search stock…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-primary shrink-0" onClick={() => setEdit(blank())}><Plus size={20} /> Add item</button>
      </div>
      {rows.length === 0 ? <Empty text="No stock items yet." /> : (
        <ul className="grid gap-2">
          {rows.map((i) => (
            <li key={i.id} className={`card !p-3 flex items-center gap-3 ${lowStock(i) ? '!bg-warn !border-warnline' : ''}`}>
              <button className="flex-1 text-left min-w-0" onClick={() => setEdit(i)} aria-label={`Edit ${i.name}`}>
                <span className="font-bold block truncate">{i.name}</span>
                <span className="text-sm text-muted block">{i.category} · {ugx(i.unitCost)} per {i.unit} · warn below {i.minThreshold}</span>
              </button>
              <span className={`text-right font-extrabold ${lowStock(i) ? 'text-warnink' : ''}`}>{i.quantity} <span className="text-sm font-semibold">{i.unit}</span>{lowStock(i) && <span className="block text-xs">Running low</span>}</span>
              <button className="btn btn-sm shrink-0" onClick={() => setRestock(i)}><PackagePlus size={18} /> Restock</button>
            </li>
          ))}
        </ul>
      )}
      {edit && <ItemForm item={edit} onClose={() => setEdit(null)} />}
      {restock && <RestockForm item={restock} onClose={() => setRestock(null)} onDone={(m) => { ui.toast(m); setRestock(null); }} />}
    </div>
  );
}

function ItemForm({ item, onClose }: { item: InventoryItem; onClose: () => void }) {
  const store = useStore();
  const ui = useUI();
  const { db } = store;
  const [f, setF] = useState(item);
  const exists = db.inventory.some((i) => i.id === item.id);
  const units = [...new Set([...db.settings.units, f.unit])];
  return (
    <Sheet title={exists ? 'Edit stock item' : 'Add stock item'} onClose={onClose}
      footer={<>
        <button className="btn btn-primary flex-1" onClick={() => { if (!f.name.trim()) { ui.toast('Please type a name', { tone: 'warn' }); return; } store.upsert('inventory', f); ui.toast('Saved'); onClose(); }}>Save</button>
        {exists && <button className="btn btn-warn" onClick={() => { const tid = store.remove('inventory', f.id); onClose(); ui.toast('Item moved to the recycle bin', { tone: 'info', action: tid ? { label: 'Undo', run: () => store.restore(tid) } : undefined }); }}><Trash2 size={18} /> Delete</button>}
      </>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField className="sm:col-span-2" label="Name" value={f.name} onChange={(v) => setF({ ...f, name: v })} />
        <SelectField label="Type" value={f.category} onChange={(v) => setF({ ...f, category: v as InventoryItem['category'] })} options={['Ingredient', 'Baking supply', 'Packaging']} />
        <SelectField label="Unit" value={f.unit} onChange={(v) => setF({ ...f, unit: v })} options={units} />
        <NumberField label="In stock now" value={f.quantity} onChange={(v) => setF({ ...f, quantity: v })} />
        <NumberField label="Warn me when below" value={f.minThreshold} onChange={(v) => setF({ ...f, minThreshold: v })} />
        <NumberField label={`Cost per ${f.unit} (UGX)`} value={f.unitCost} onChange={(v) => setF({ ...f, unitCost: v })} />
        <SelectField label="Usual supplier" value={f.supplierId || ''} onChange={(v) => setF({ ...f, supplierId: v || undefined })} options={[{ value: '', label: '- none -' }, ...db.suppliers.map((s) => ({ value: s.id, label: s.name }))]} />
      </div>
    </Sheet>
  );
}

function RestockForm({ item, onClose, onDone }: { item: InventoryItem; onClose: () => void; onDone: (msg: string) => void }) {
  const store = useStore();
  const [qty, setQty] = useState(0);
  const [cost, setCost] = useState(0);
  return (
    <Sheet title={`Restock ${item.name}`} onClose={onClose}
      footer={<button className="btn btn-primary flex-1" disabled={qty <= 0} onClick={() => { store.restock(item.id, qty, cost || undefined); onDone(`Added ${qty} ${item.unit}${cost ? ' and saved the expense' : ''} 👍`); }}>Add to stock</button>}>
      <div className="grid gap-3">
        <p>Now: <b>{item.quantity} {item.unit}</b></p>
        <NumberField label={`How many ${item.unit} did you buy?`} value={qty} onChange={setQty} />
        <NumberField label="Total paid (UGX) - optional, saves it as an expense" value={cost} onChange={setCost} />
      </div>
    </Sheet>
  );
}

function Recipes() {
  const { db } = useStore();
  const [edit, setEdit] = useState<Recipe | null>(null);
  const blank = (): Recipe => ({ id: uid('rec'), name: '', category: db.settings.categories[0], lines: [], laborMinutes: 60, sellingPrice: 0 });
  return (
    <div className="grid gap-3">
      <button className="btn btn-primary w-full sm:w-auto sm:justify-self-start" onClick={() => setEdit(blank())}><Plus size={20} /> New recipe</button>
      {db.recipes.length === 0 ? <Empty text="No recipes yet. Add one to see what each cake really costs." /> : (
        <ul className="grid gap-2 md:grid-cols-2">
          {db.recipes.map((r) => {
            const c = recipeCost(r, db.inventory, db.settings);
            return (
              <li key={r.id}>
                <button className="card w-full text-left hover:bg-surface2 grid gap-1" onClick={() => setEdit(r)}>
                  <span className="font-extrabold text-lg">{r.name}</span>
                  <span className="text-sm text-muted">{r.category}</span>
                  <span className="flex justify-between"><span>Costs you</span><b>{ugx(c.total)}</b></span>
                  <span className="flex justify-between"><span>You sell at</span><b>{ugx(r.sellingPrice)}</b></span>
                  <span className={`flex justify-between font-bold ${c.margin < 20 ? 'text-warnink' : 'text-okink'}`}><span>Profit per cake</span><span>{ugx(c.profit)} ({Math.round(c.margin)}%)</span></span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {edit && <RecipeForm recipe={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function RecipeForm({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const store = useStore();
  const ui = useUI();
  const { db } = store;
  const [r, setR] = useState<Recipe>(recipe);
  const exists = db.recipes.some((x) => x.id === recipe.id);
  const c = recipeCost(r, db.inventory, db.settings);
  const listed = db.priceList.filter((p) => p.product.toLowerCase() === r.name.trim().toLowerCase() && p.price > 0);
  const setLine = (i: number, patch: Partial<Recipe['lines'][number]>) => setR({ ...r, lines: r.lines.map((l, j) => (j === i ? { ...l, ...patch } : l)) });

  return (
    <Sheet title={exists ? 'Recipe & costing' : 'New recipe'} onClose={onClose} wide
      footer={<>
        <button className="btn btn-primary flex-1" onClick={() => { if (!r.name.trim()) { ui.toast('Please name the recipe', { tone: 'warn' }); return; } store.upsert('recipes', r); ui.toast('Recipe saved'); onClose(); }}>Save recipe</button>
        {exists && <button className="btn btn-warn" onClick={() => { const tid = store.remove('recipes', r.id); onClose(); ui.toast('Recipe moved to the recycle bin', { tone: 'info', action: tid ? { label: 'Undo', run: () => store.restore(tid) } : undefined }); }}><Trash2 size={18} /> Delete</button>}
      </>}>
      <div className="grid gap-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label="Recipe name (matches the cake name on orders)" value={r.name} onChange={(v) => setR({ ...r, name: v })} />
          <SelectField label="Category" value={r.category} onChange={(v) => setR({ ...r, category: v })} options={db.settings.categories} />
        </div>
        <div>
          <div className="label">Ingredients & supplies for ONE cake</div>
          <ul className="grid gap-2">
            {r.lines.map((l, i) => {
              const it = db.inventory.find((x) => x.id === l.itemId);
              return (
                <li key={i} className="grid grid-cols-[1fr_6rem_auto] gap-2 items-center">
                  <select className="input" aria-label="Ingredient" value={l.itemId} onChange={(e) => setLine(i, { itemId: e.target.value })}>
                    {db.inventory.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                  </select>
                  <input className="input" type="number" min={0} step="any" inputMode="decimal" aria-label={`Quantity in ${it?.unit}`} value={l.qty} onChange={(e) => setLine(i, { qty: Number(e.target.value) })} />
                  <button className="btn btn-ghost !px-2" aria-label="Remove ingredient" onClick={() => setR({ ...r, lines: r.lines.filter((_, j) => j !== i) })}><Trash2 size={18} /></button>
                  <span className="col-span-3 -mt-1 text-xs text-muted">{it?.unit} · {ugx((it?.unitCost || 0) * l.qty)}</span>
                </li>
              );
            })}
          </ul>
          <button className="btn btn-sm mt-2" disabled={!db.inventory.length} onClick={() => setR({ ...r, lines: [...r.lines, { itemId: db.inventory[0].id, qty: 1 }] })}><Plus size={18} /> Add ingredient</button>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <NumberField label="Baking & decorating time (minutes)" value={r.laborMinutes} onChange={(v) => setR({ ...r, laborMinutes: v })} />
          <NumberField label={`Overhead (gas, power) UGX`} value={r.overheadUGX ?? db.settings.overheadPerCake} onChange={(v) => setR({ ...r, overheadUGX: v })} />
          <NumberField label="Profit markup %" value={r.markupPercent ?? db.settings.defaultMarkup} onChange={(v) => setR({ ...r, markupPercent: v })} />
        </div>
        <div className="card bg-surface2 grid gap-1">
          <div className="flex justify-between"><span>Ingredients</span><b>{ugx(c.ingredients)}</b></div>
          <div className="flex justify-between"><span>Your time ({r.laborMinutes} min @ {ugx(db.settings.labourRatePerHour)}/hr)</span><b>{ugx(c.labour)}</b></div>
          <div className="flex justify-between"><span>Overhead</span><b>{ugx(c.overhead)}</b></div>
          <div className="flex justify-between text-lg font-extrabold border-t border-line pt-1"><span>Total cost</span><span>{ugx(c.total)}</span></div>
          <div className="flex justify-between items-center gap-2"><span>Suggested price (+{c.markup}%)</span><b>{ugx(c.suggested)}</b></div>
          <button className="btn btn-sm justify-self-start" onClick={() => setR({ ...r, sellingPrice: c.suggested })}>Use suggested price</button>
        </div>
        {listed.length > 0 && (
          <div className="card grid gap-1">
            <div className="label">Your price list for this cake (cost {ugx(c.total)})</div>
            {listed.map((p) => (
              <div key={p.id} className={`flex justify-between gap-2 font-semibold ${p.price - c.total >= 0 ? 'text-okink' : 'text-warnink'}`}><span>{[p.size, p.flavor].filter(Boolean).join(' · ') || 'Any size and flavour'}</span><span>{ugx(p.price)} → {p.price - c.total >= 0 ? 'profit' : 'loss'} {ugx(Math.abs(p.price - c.total))}</span></div>
            ))}
          </div>
        )}
        <NumberField label="Your selling price (UGX)" value={r.sellingPrice} onChange={(v) => setR({ ...r, sellingPrice: v })} />
        <div className={`rounded-2xl p-3 font-extrabold text-lg ${c.margin < 20 ? 'bg-warn text-warnink' : 'bg-ok text-okink'}`}>
          Profit per cake: {ugx(c.profit)} · Margin {Math.round(c.margin)}%
        </div>
      </div>
    </Sheet>
  );
}
