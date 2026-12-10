import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Empty, PageHeader, Sheet, TextField } from '../components/ui';
import { balance, paid } from '../lib/calc';
import { uid, ugx } from '../lib/format';

export default function Customers() {
  const { db, upsert } = useStore();
  const ui = useUI();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState({ name: '', phone: '', address: '', notes: '', birthday: '', favouriteFlavors: '' });
  const list = db.customers.filter((c) => (c.name + c.phone).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  const stats = (id: string, name: string) => {
    const os = db.orders.filter((o) => (o.customerId === id || (!o.customerId && o.customerName === name)) && o.status !== 'cancelled');
    return { count: os.length, spent: os.reduce((s, o) => s + paid(o), 0), owed: os.reduce((s, o) => s + balance(o), 0) };
  };
  return (
    <div>
      <PageHeader title="Customers" sub={`${db.customers.length} customers`} actions={<button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={20} /> Add customer</button>} />
      <input className="input mb-4" type="search" aria-label="Search customers" placeholder="Search by name or phone…" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length === 0 ? <Empty text="No customers found." /> : (
        <ul className="grid gap-2 md:grid-cols-2">
          {list.map((c) => {
            const s = stats(c.id, c.name);
            return (
              <li key={c.id}>
                <button className="card w-full text-left hover:bg-surface2 flex justify-between gap-3" onClick={() => ui.open({ kind: 'customer', id: c.id })}>
                  <span className="min-w-0"><b className="block text-lg truncate">{c.name}</b><span className="text-muted block">{c.phone}</span><span className="text-sm text-muted">{s.count} order{s.count === 1 ? '' : 's'} · paid {ugx(s.spent)}</span></span>
                  {s.owed > 0 && <span className="badge badge-warn self-start shrink-0">Owes {ugx(s.owed)}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {adding && (
        <Sheet title="New customer" onClose={() => setAdding(false)} footer={<button className="btn btn-primary flex-1" onClick={() => {
          if (!f.name.trim()) { ui.toast('Please type a name', { tone: 'warn' }); return; }
          upsert('customers', { id: uid('cus'), ...f, name: f.name.trim() });
          setAdding(false); setF({ name: '', phone: '', address: '', notes: '', birthday: '', favouriteFlavors: '' }); ui.toast('Customer saved');
        }}>Save customer</button>}>
          <div className="grid gap-3">
            <TextField label="Name" value={f.name} onChange={(v) => setF({ ...f, name: v })} />
            <TextField label="Phone" type="tel" value={f.phone} onChange={(v) => setF({ ...f, phone: v })} />
            <TextField label="Address" value={f.address} onChange={(v) => setF({ ...f, address: v })} />
            <TextField label="Likes & notes" value={f.notes} onChange={(v) => setF({ ...f, notes: v })} />
            <TextField label="Birthday" type="date" value={f.birthday} onChange={(v) => setF({ ...f, birthday: v })} />
            <TextField label="Favourite flavours" value={f.favouriteFlavors} onChange={(v) => setF({ ...f, favouriteFlavors: v })} placeholder="e.g. Red velvet, lemon" />
          </div>
        </Sheet>
      )}
    </div>
  );
}
