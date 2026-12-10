import { useState } from 'react';
import { Phone, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Empty, NumberField, PageHeader, SelectField, Sheet, Tabs, TextField } from '../components/ui';
import { niceDate, uid, ugx } from '../lib/format';
import type { Equipment, Supplier } from '../lib/types';

type Tab = 'suppliers' | 'equipment';

export default function Suppliers() {
  const ui = useUI();
  const tab: Tab = ui.sub === 'equipment' ? 'equipment' : 'suppliers';
  return (
    <div>
      <PageHeader title="Suppliers" sub="Who you buy from, and your equipment" />
      <Tabs<Tab> value={tab} onChange={(t) => ui.go('suppliers', t === 'suppliers' ? '' : t)} tabs={[{ id: 'suppliers', label: 'Suppliers' }, { id: 'equipment', label: 'Equipment' }]} />
      {tab === 'suppliers' ? <SupplierList /> : <EquipmentList />}
    </div>
  );
}

function SupplierList() {
  const store = useStore();
  const ui = useUI();
  const [edit, setEdit] = useState<Supplier | null>(null);
  const blank = (): Supplier => ({ id: uid('sup'), name: '', phone: '', supplies: '', prices: '', owing: 0 });
  return (
    <div className="grid gap-3">
      <button className="btn btn-primary justify-self-start" onClick={() => setEdit(blank())}><Plus size={20} /> Add supplier</button>
      {store.db.suppliers.length === 0 ? <Empty text="No suppliers yet." /> : (
        <ul className="grid gap-2 md:grid-cols-2">
          {store.db.suppliers.map((s) => (
            <li key={s.id}>
              <button className="card w-full text-left hover:bg-surface2 grid gap-1" onClick={() => setEdit(s)}>
                <b className="text-lg">{s.name}</b>
                <span className="text-muted">{s.supplies}</span>
                {s.prices && <span className="text-sm">{s.prices}</span>}
                {s.owing > 0 && <span className="badge badge-warn justify-self-start">You owe {ugx(s.owing)}{s.payDue ? ` · by ${niceDate(s.payDue)}` : ''}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {edit && (
        <Sheet title={store.db.suppliers.some((x) => x.id === edit.id) ? 'Supplier details' : 'New supplier'} onClose={() => setEdit(null)}
          footer={<>
            <button className="btn btn-primary flex-1" onClick={() => { if (!edit.name.trim()) { ui.toast('Please type a name', { tone: 'warn' }); return; } store.upsert('suppliers', edit); setEdit(null); ui.toast('Supplier saved'); }}>Save</button>
            {store.db.suppliers.some((x) => x.id === edit.id) && <button className="btn btn-warn" onClick={() => { const tid = store.remove('suppliers', edit.id); setEdit(null); ui.toast('Supplier moved to the recycle bin', { tone: 'info', action: tid ? { label: 'Undo', run: () => store.restore(tid) } : undefined }); }}><Trash2 size={18} /></button>}
          </>}>
          <div className="grid gap-3">
            <TextField label="Name" value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} />
            <TextField label="Phone" type="tel" value={edit.phone} onChange={(v) => setEdit({ ...edit, phone: v })} />
            {edit.phone && <a className="btn" href={`tel:${edit.phone}`}><Phone size={18} /> Call</a>}
            <TextField label="What they supply" value={edit.supplies} onChange={(v) => setEdit({ ...edit, supplies: v })} />
            <TextField label="Prices" value={edit.prices} onChange={(v) => setEdit({ ...edit, prices: v })} placeholder="e.g. Flour UGX 3,400/kg" />
            <NumberField label="Amount you owe them (UGX)" value={edit.owing} onChange={(v) => setEdit({ ...edit, owing: v })} />
            <TextField label="Pay by (date)" type="date" value={edit.payDue || ''} onChange={(v) => setEdit({ ...edit, payDue: v || undefined })} />
          </div>
        </Sheet>
      )}
    </div>
  );
}

function EquipmentList() {
  const store = useStore();
  const ui = useUI();
  const [edit, setEdit] = useState<Equipment | null>(null);
  return (
    <div className="grid gap-3">
      <button className="btn btn-primary justify-self-start" onClick={() => setEdit({ id: uid('eq'), name: '', status: 'Working' })}><Plus size={20} /> Add equipment</button>
      {store.db.equipment.length === 0 ? <Empty text="No equipment listed." /> : (
        <ul className="grid gap-2 md:grid-cols-2">
          {store.db.equipment.map((e) => (
            <li key={e.id}>
              <button className="card w-full text-left hover:bg-surface2 grid gap-1" onClick={() => setEdit(e)}>
                <b className="text-lg">{e.name}</b>
                <span className={`badge justify-self-start ${e.status === 'Working' ? 'badge-ok' : 'badge-warn'}`}>{e.status}</span>
                {e.notes && <span className="text-sm text-muted">{e.notes}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {edit && (
        <Sheet title="Equipment" onClose={() => setEdit(null)}
          footer={<>
            <button className="btn btn-primary flex-1" onClick={() => { if (!edit.name.trim()) { ui.toast('Please type a name', { tone: 'warn' }); return; } store.upsert('equipment', edit); setEdit(null); ui.toast('Saved'); }}>Save</button>
            {store.db.equipment.some((x) => x.id === edit.id) && <button className="btn btn-warn" onClick={() => { const tid = store.remove('equipment', edit.id); setEdit(null); ui.toast('Moved to the recycle bin', { tone: 'info', action: tid ? { label: 'Undo', run: () => store.restore(tid) } : undefined }); }}><Trash2 size={18} /></button>}
          </>}>
          <div className="grid gap-3">
            <TextField label="Name" value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} />
            <SelectField label="Condition" value={edit.status} onChange={(v) => setEdit({ ...edit, status: v as Equipment['status'] })} options={['Working', 'Needs repair', 'Replace soon']} />
            <TextField label="Bought on" type="date" value={edit.boughtOn || ''} onChange={(v) => setEdit({ ...edit, boughtOn: v || undefined })} />
            <NumberField label="Cost (UGX)" value={edit.cost || 0} onChange={(v) => setEdit({ ...edit, cost: v || undefined })} />
            <TextField label="Notes" value={edit.notes || ''} onChange={(v) => setEdit({ ...edit, notes: v })} />
          </div>
        </Sheet>
      )}
    </div>
  );
}
