import { useState } from 'react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { NumberField, SelectField, Sheet, TextField } from './ui';
import { today } from '../lib/format';

/** Fewest possible steps: amount, tap a category, Save. Everything else is optional. */
export function ExpenseForm() {
  const { db, addExpense } = useStore();
  const ui = useUI();
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState(db.settings.expenseCategories[0]);
  const [desc, setDesc] = useState('');
  const [date, setDate] = useState(today());
  const [supplierId, setSupplierId] = useState('');
  const [itemId, setItemId] = useState('');
  const [qty, setQty] = useState(0);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!(amount > 0)) { ui.toast('Please enter how much you spent', { tone: 'warn' }); return; }
    addExpense({ amount, category, description: desc || category, date, supplierId: supplierId || undefined, itemId: itemId && qty > 0 ? itemId : undefined, itemQty: itemId && qty > 0 ? qty : undefined });
    ui.toast(itemId && qty > 0 ? 'Expense saved and stock increased 👍' : 'Expense saved 👍');
    ui.close();
  };
  const item = db.inventory.find((i) => i.id === itemId);

  return (
    <Sheet title="Add expense" onClose={ui.close}
      footer={<>
        <button form="exp-form" type="submit" className="btn btn-primary flex-1">Save expense</button>
        <button className="btn" onClick={ui.close} type="button">Cancel</button>
      </>}>
      <form id="exp-form" onSubmit={save} className="grid gap-3">
        <NumberField label="Amount spent (UGX)" value={amount} onChange={setAmount} />
        <div>
          <div className="label">What for?</div>
          <div className="flex flex-wrap gap-2">
            {db.settings.expenseCategories.map((c) => (
              <button type="button" key={c} className={`btn btn-sm ${c === category ? 'btn-primary' : ''}`} aria-pressed={c === category} onClick={() => setCategory(c)}>{c}</button>
            ))}
          </div>
        </div>
        <TextField label="Note (optional)" value={desc} onChange={setDesc} placeholder="e.g. Flour from Owino" />
        <TextField label="Date" type="date" value={date} onChange={setDate} />
        <SelectField label="Supplier (optional)" value={supplierId} onChange={setSupplierId} options={[{ value: '', label: '- none -' }, ...db.suppliers.map((s) => ({ value: s.id, label: s.name }))]} />
        <SelectField label="Also add to stock? (optional)" value={itemId} onChange={setItemId} options={[{ value: '', label: '- no -' }, ...db.inventory.map((i) => ({ value: i.id, label: i.name }))]} />
        {itemId && <NumberField label={`How much ${item?.name || ''} did you buy? (${item?.unit})`} value={qty} onChange={setQty} />}
      </form>
    </Sheet>
  );
}
