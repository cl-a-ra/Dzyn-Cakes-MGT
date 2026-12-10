import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Bell, Download, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useStore, normalise } from '../lib/store/store';
import { useUI, type ThemePref } from '../lib/ui';
import { NumberField, PageHeader, TextField } from '../components/ui';
import { downloadFile, toCSV, today, ugx, niceDate } from '../lib/format';
import { balance, paid } from '../lib/calc';
import { hashPin, newSalt, verifyPin } from '../lib/pin';
import { repo } from '../lib/store/localRepository';
import type { SnapshotInfo } from '../lib/store/repository';
import type { DB, Settings as S, StatusDef } from '../lib/types';
import { defaultStatuses, slugKey, statusName } from '../lib/status';
import { PriceListEditor } from '../components/PriceListEditor';
import { FontControl } from '../components/Shell';

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="card grid gap-3"><h2 className="font-extrabold text-lg">{title}</h2>{children}</section>
);

function StatusEditor() {
  const { db, updateSettings } = useStore();
  const ui = useUI();
  const list = db.settings.orderStatuses;
  const [v, setV] = useState('');
  const save = (l: StatusDef[]) => updateSettings({ orderStatuses: l });
  const patch = (key: string, p: Partial<StatusDef>) => save(list.map((x) => (x.key === key ? { ...x, ...p } : x)));
  const move = (i: number, d: number) => { const l = [...list]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; save(l); };
  const used = (key: string) => db.orders.some((o) => o.status === key) || db.trash.some((t) => t.kind === 'order' && (t.data as { status?: string }).status === key);
  const del = (x: StatusDef) => {
    if (used(x.key)) { ui.toast('Some orders still use this step. Move them first, or just hide it.', { tone: 'warn' }); return; }
    save(list.filter((y) => y.key !== x.key));
  };
  return (
    <div>
      <div className="label">Order steps (rename, reorder or hide them; the six standard steps keep their special jobs)</div>
      <ul className="grid gap-2 mb-2">
        {list.map((x, i) => (
          <li key={x.key} className="card !p-2 flex flex-wrap items-center gap-2">
            <input className="input flex-1 min-w-[10rem]" aria-label={`Name of step ${i + 1}`} value={x.name} onChange={(e) => patch(x.key, { name: e.target.value })} onBlur={(e) => { if (!e.target.value.trim()) patch(x.key, { name: defaultStatuses().find((d) => d.key === x.key)?.name ?? 'Step' }); }} />
            <button className="btn btn-sm" aria-label={`Move ${x.name} up`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
            <button className="btn btn-sm" aria-label={`Move ${x.name} down`} disabled={i === list.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
            <button className="btn btn-sm" aria-pressed={!!x.hidden} onClick={() => patch(x.key, { hidden: !x.hidden })}>{x.hidden ? 'Show' : 'Hide'}</button>
            {!x.builtin && <button className="btn btn-ghost !px-2" aria-label={`Delete step ${x.name}`} onClick={() => del(x)}><Trash2 size={18} /></button>}
            {x.builtin && <span className="text-xs text-muted">{x.key === 'preparing' ? 'takes stock' : x.key === 'delivered' ? 'counts as sold' : x.key === 'cancelled' ? 'puts stock back' : 'standard'}</span>}
          </li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = v.trim(); if (t) save([...list, { key: slugKey(t, list.map((y) => y.key)), name: t }]); setV(''); }}>
        <input className="input" aria-label="Add an order step" placeholder="Add new step…" value={v} onChange={(e) => setV(e.target.value)} />
        <button className="btn" type="submit">Add</button>
      </form>
    </div>
  );
}

function ListEditor({ label, items, onChange }: { label: string; items: string[]; onChange: (v: string[]) => void }) {
  const [v, setV] = useState('');
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-2 mb-2">
        {items.map((i) => (
          <span key={i} className="badge !text-sm !py-1 gap-1">{i}<button className="min-w-8 min-h-8 flex items-center justify-center" aria-label={`Remove ${i}`} onClick={() => onChange(items.filter((x) => x !== i))}><X size={14} /></button></span>
        ))}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = v.trim(); if (t && !items.includes(t)) onChange([...items, t]); setV(''); }}>
        <input className="input" aria-label={`Add to ${label}`} placeholder="Add new…" value={v} onChange={(e) => setV(e.target.value)} />
        <button className="btn" type="submit">Add</button>
      </form>
    </div>
  );
}

export default function Settings() {
  const store = useStore();
  const { db } = store;
  const ui = useUI();
  const s = db.settings;
  const set = (p: Partial<S>) => store.updateSettings(p);
  const [snaps, setSnaps] = useState<SnapshotInfo[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pinA, setPinA] = useState('');
  const [pinOld, setPinOld] = useState('');
  const perm = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;
  useEffect(() => { repo.listSnapshots().then(setSnaps).catch(() => {}); }, []);

  const exportJSON = async () => {
    // photos and documents live in IndexedDB; embed them as data URLs so the single file is a complete backup
    const ids = [...db.gallery, ...db.documents, ...db.trash.filter((t) => t.kind === 'gallery' || t.kind === 'document').map((t) => t.data as { id: string })].map((x) => x.id);
    const { blobs } = await repo.exportBlobs(ids);
    downloadFile(`dzyn-cakes-backup-${today()}.json`, JSON.stringify({ ...db, _files: blobs }), 'application/json');
    const n = Object.keys(blobs).length;
    ui.toast(`Backup downloaded${n ? ` with ${n} photo${n === 1 ? '' : 's'}/document${n === 1 ? '' : 's'}` : ''}. Keep it somewhere safe 💾`);
  };
  const exportCSV = (what: 'orders' | 'expenses' | 'customers') => {
    const rows: (string | number | undefined)[][] =
      what === 'orders' ? [['Order', 'Customer', 'Phone', 'Product', 'Size', 'Flavour', 'Qty', 'Order date', 'Delivery date', 'Status', 'Total UGX', 'Paid UGX', 'Balance UGX', 'Notes'],
        ...db.orders.map((o) => [o.id, o.customerName, o.phone, o.productName, o.size, o.flavor, o.quantity, o.orderDate, o.deliveryDate, statusName(s, o.status), o.totalPrice, paid(o), balance(o), o.customization])]
      : what === 'expenses' ? [['Date', 'Category', 'Description', 'Amount UGX'], ...db.expenses.map((e) => [e.date, e.category, e.description, e.amount])]
      : [['Name', 'Phone', 'Address', 'Notes', 'Orders', 'Paid UGX', 'Owes UGX'], ...db.customers.map((c) => { const os = db.orders.filter((o) => o.customerId === c.id && o.status !== 'cancelled'); return [c.name, c.phone, c.address, c.notes, os.length, os.reduce((a, o) => a + paid(o), 0), os.reduce((a, o) => a + balance(o), 0)]; })];
    downloadFile(`dzyn-${what}-${today()}.csv`, toCSV(rows), 'text/csv');
  };
  const importFile = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as Partial<DB> & { _files?: Record<string, string> };
      if (!data || !Array.isArray(data.orders) || !data.settings) throw new Error('bad');
      if (!(await ui.confirm({ title: 'Restore this backup?', body: `This replaces everything now in the app with the backup (${data.orders.length} orders). A safety copy of your current data is saved first.`, yes: 'Yes, restore' }))) return;
      await store.snapshot();
      if (data._files) await repo.importBlobs(data._files);
      delete data._files;
      store.replaceAll(normalise(data));
      ui.toast('Backup restored 🎉');
    } catch { ui.toast('That file does not look like a DZYN CAKES MGT backup.', { tone: 'warn' }); }
  };
  const restoreSnap = async (id: string) => {
    if (!(await ui.confirm({ title: 'Go back to this saved copy?', body: `Saved ${new Date(id).toLocaleString('en-GB')}. Your current data will be replaced (a new safety copy is kept).`, yes: 'Yes, go back' }))) return;
    const d = await repo.loadSnapshot(id);
    if (d) { await store.snapshot(); store.replaceAll(d); ui.toast('Restored'); }
  };
  const enableNotifications = async () => {
    if (typeof Notification === 'undefined') { ui.toast('This browser cannot show notifications.', { tone: 'warn' }); return; }
    const p = await Notification.requestPermission();
    if (p === 'granted') { set({ notify: { ...s.notify, enabled: true } }); ui.toast('Reminders are on. I will nudge you gently 🔔'); }
    else ui.toast('Notifications were not allowed in the browser.', { tone: 'warn' });
  };
  const setPin = async () => {
    if (pinA.length < 4) { ui.toast('Use at least 4 digits', { tone: 'warn' }); return; }
    if (s.pinHash && s.pinSalt && !(await verifyPin(pinOld, s.pinSalt, s.pinHash))) { ui.toast('The current PIN is not right', { tone: 'warn' }); return; }
    const salt = newSalt();
    set({ pinSalt: salt, pinHash: await hashPin(pinA, salt) });
    setPinA(''); setPinOld('');
    ui.toast('PIN saved. The app will ask for it when opened.');
  };
  const removePin = async () => {
    if (s.pinHash && s.pinSalt && !(await verifyPin(pinOld, s.pinSalt, s.pinHash))) { ui.toast('Type your current PIN to remove it', { tone: 'warn' }); return; }
    set({ pinHash: undefined, pinSalt: undefined }); setPinOld(''); ui.toast('PIN removed');
  };
  const hasSample = [db.orders, db.customers, db.inventory, db.recipes, db.expenses, db.suppliers].some((a) => a.some((x) => x.sample));

  return (
    <div className="grid gap-4 max-w-3xl">
      <PageHeader title="Settings" />
      <Card title="Simple mode">
        <label className="flex items-center justify-between gap-3 min-h-14 text-lg font-semibold">
          Show only Today, Orders and Finances
          <input type="checkbox" className="w-8 h-8 accent-[var(--link)]" checked={!!s.simpleMode} onChange={(e) => set({ simpleMode: e.target.checked })} />
        </label>
        <p className="text-muted">Hides the other pages so there is less to look at. Nothing is deleted. {s.simpleMode ? 'To go back, untick this box (Settings is the gear at the top).' : 'You can switch it off here at any time.'}</p>
      </Card>

      <Card title="Your bakery">
        <div className="grid sm:grid-cols-2 gap-3">
          <TextField label="Business name" value={s.businessName} onChange={(v) => set({ businessName: v })} />
          <TextField label="Your name (for greetings)" value={s.ownerName} onChange={(v) => set({ ownerName: v })} />
          <TextField label="Phone (on invoices)" value={s.phone} onChange={(v) => set({ phone: v })} />
          <TextField label="Address (on invoices)" value={s.address} onChange={(v) => set({ address: v })} />
        </div>
      </Card>

      <Card title="How the app looks">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="font-semibold">Colours:</span>
          {(['light', 'dark', 'system'] as ThemePref[]).map((t) => <button key={t} className={`btn btn-sm capitalize ${ui.prefs.theme === t ? 'btn-primary' : ''}`} aria-pressed={ui.prefs.theme === t} onClick={() => ui.setTheme(t)}>{t === 'system' ? 'Match phone' : t}</button>)}
        </div>
        <div className="flex flex-wrap gap-3 items-center"><span className="font-semibold">Text size:</span><FontControl /></div>
        <p className="text-muted">This sentence shows how big the writing is. Tap A+ if it is too small.</p>
      </Card>

      <Card title="Cake price list"><PriceListEditor /></Card>

      <Card title="Costing & pricing">
        <div className="grid sm:grid-cols-3 gap-3">
          <NumberField label="Your time per hour (UGX)" value={s.labourRatePerHour} onChange={(v) => set({ labourRatePerHour: v })} />
          <NumberField label="Overhead per cake (UGX)" value={s.overheadPerCake} onChange={(v) => set({ overheadPerCake: v })} hint="Gas, power, water" />
          <NumberField label="Usual profit markup %" value={s.defaultMarkup} onChange={(v) => set({ defaultMarkup: v })} />
        </div>
      </Card>

      <Card title="Lists">
        <ListEditor label="Cake categories" items={s.categories} onChange={(v) => set({ categories: v })} />
        <ListEditor label="Units (kg, tray…)" items={s.units} onChange={(v) => set({ units: v })} />
        <ListEditor label="Expense categories" items={s.expenseCategories} onChange={(v) => set({ expenseCategories: v })} />
        <StatusEditor />
      </Card>

      <Card title="Reminders">
        <button className={`btn ${s.notify.enabled && perm === 'granted' ? '' : 'btn-primary'}`} onClick={() => (s.notify.enabled && perm === 'granted' ? set({ notify: { ...s.notify, enabled: false } }) : enableNotifications())}>
          <Bell size={20} /> {s.notify.enabled && perm === 'granted' ? 'Phone alerts are ON - tap to turn off' : 'Turn on phone alerts'}
        </button>
        {perm === 'denied' && <p className="text-warnink font-semibold">Alerts are blocked in your browser settings for this site.</p>}
        {([['delivery', 'Deliveries today & tomorrow'], ['balance', 'Customers who still owe money'], ['lowStock', 'Low stock'], ['baking', 'Baking tasks'], ['supplier', 'Supplier payments'], ['birthday', 'Customer birthdays (a week before)']] as [keyof S['notify'], string][]).map(([k, l]) => (
          <label key={k} className="flex items-center justify-between gap-3 min-h-12 font-semibold">
            {l}
            <input type="checkbox" className="w-7 h-7 accent-[var(--link)]" checked={s.notify[k]} onChange={(e) => set({ notify: { ...s.notify, [k]: e.target.checked } })} />
          </label>
        ))}
        <p className="text-xs text-muted">Alerts appear when the app is opened and while it stays open. Turned-off types also disappear from your reminder list.</p>
      </Card>

      <Card title="Lock with a PIN">
        <p className="text-muted">{s.pinHash ? 'A PIN is set. The app asks for it each time it opens.' : 'Optional: ask for a PIN when the app opens.'}</p>
        {s.pinHash && <TextField label="Current PIN" type="password" inputMode="numeric" value={pinOld} onChange={(v) => setPinOld(v.replace(/\D/g, ''))} />}
        <TextField label={s.pinHash ? 'New PIN (4-8 digits)' : 'Choose a PIN (4-8 digits)'} type="password" inputMode="numeric" value={pinA} onChange={(v) => setPinA(v.replace(/\D/g, '').slice(0, 8))} />
        <div className="flex gap-2 flex-wrap">
          <button className="btn btn-primary" onClick={setPin}>{s.pinHash ? 'Change PIN' : 'Set PIN'}</button>
          {s.pinHash && <button className="btn" onClick={removePin}>Remove PIN</button>}
          {s.pinHash && <button className="btn" onClick={() => location.reload()}>Lock now</button>}
        </div>
      </Card>

      <Card title="Backup & export">
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => void exportJSON()}><Download size={20} /> Backup everything (JSON)</button>
          <button className="btn" onClick={() => fileRef.current?.click()}><Upload size={20} /> Restore from backup</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Restore from backup file" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFile(f); e.target.value = ''; }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => exportCSV('orders')}>Orders (CSV)</button>
          <button className="btn" onClick={() => exportCSV('expenses')}>Expenses (CSV)</button>
          <button className="btn" onClick={() => exportCSV('customers')}>Customers (CSV)</button>
        </div>
        <p className="text-sm text-muted">CSV files open in Excel. Reports can be saved as PDF from the Reports page. The JSON backup includes your cake photos and documents, so it can be big if you have many.</p>
        <div>
          <div className="label">Automatic saved copies (one a day, last 7; photos and documents are included when they total under 25 MB)</div>
          {snaps.length === 0 ? <p className="text-muted">None yet.</p> : (
            <ul className="grid gap-2">{snaps.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-2 card !p-2"><span>{new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {x.orders} orders{x.files ? ` · ${x.files} files` : ''}{x.filesSkipped ? ` · ${x.filesSkipped} photos/documents not copied (too large)` : ''}</span><button className="btn btn-sm" onClick={() => void restoreSnap(x.id)}><RotateCcw size={16} /> Restore</button></li>
            ))}</ul>
          )}
          <button className="btn btn-sm mt-2" onClick={async () => { await store.snapshot(); setSnaps(await repo.listSnapshots()); ui.toast('Saved a copy now'); }}>Save a copy now</button>
        </div>
      </Card>

      <Card title={`Recycle bin (${db.trash.length})`}>
        {db.trash.length === 0 ? <p className="text-muted">Deleted things wait here so you can bring them back.</p> : (
          <>
            <ul className="grid gap-2">{db.trash.map((t) => (
              <li key={t.id} className="card !p-2 flex items-center gap-2"><span className="flex-1 min-w-0 truncate"><b>{t.label}</b> <span className="text-sm text-muted">{t.kind} · {niceDate(t.deletedAt.slice(0, 10))}</span></span><button className="btn btn-sm" onClick={() => { store.restore(t.id); ui.toast('Brought back 👍'); }}>Restore</button><button className="btn btn-ghost !px-2" aria-label={`Delete ${t.label} for good`} onClick={() => store.purgeTrash(t.id)}><Trash2 size={18} /></button></li>
            ))}</ul>
            <button className="btn btn-warn" onClick={async () => { if (await ui.confirm({ title: 'Empty the recycle bin?', body: 'These items will be gone for good.', yes: 'Yes, empty it' })) store.purgeTrash(); }}>Empty recycle bin</button>
          </>
        )}
      </Card>

      <Card title="Sample data">
        <p className="text-muted">The app came with clearly marked SAMPLE customers, orders and stock (ending in "(SAMPLE)" or dated around today) so you can try it out.</p>
        <div className="flex gap-2 flex-wrap">
          <button className="btn btn-warn" disabled={!hasSample} onClick={async () => { if (await ui.confirm({ title: 'Clear the sample data?', body: 'Only the sample records are removed. Anything you added yourself stays. Make a backup first if unsure.', yes: 'Yes, clear sample data' })) { await store.snapshot(); store.clearSample(); ui.toast('Sample data cleared. Time for your real orders!'); } }}>Clear sample data</button>
          <button className="btn" onClick={() => { store.loadSample(); ui.toast('Sample data added'); }}>Add sample data back</button>
        </div>
      </Card>
      <p className="text-center text-sm text-muted pb-4">{s.businessName} · all amounts in UGX ({ugx(1000)}) · works offline</p>
    </div>
  );
}
