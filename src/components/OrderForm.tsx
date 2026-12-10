import { useEffect, useRef, useState } from 'react';
import { Camera, ClipboardPaste, Mic, Sparkles, Square } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Field, NumberField, SelectField, Sheet, TextField } from './ui';
import { addDays, today, ugx } from '../lib/format';
import { parseOrder, orderFromParsed, type ParsedOrder } from '../lib/parser';
import type { Order } from '../lib/types';
import { findPrice } from '../lib/calc';
import { startDictation, voiceSupported } from '../lib/voice';
import { OCR_DOWNLOAD_MB, ocrConsented, ocrSupported, readImageText, rememberOcrConsent } from '../lib/ocr';

export function OrderForm({ editId, prefill, whatsapp }: { editId?: string; prefill?: Partial<Order>; whatsapp?: boolean }) {
  const { db, addOrder, updateOrder } = useStore();
  const ui = useUI();
  const existing = editId ? db.orders.find((o) => o.id === editId) : undefined;
  const [o, setO] = useState<Partial<Order>>(() => existing || {
    customerName: '', phone: '', productName: '', category: db.settings.categories[0], size: '', flavor: '', quantity: 1, customization: '',
    deliveryDate: addDays(today(), 2), deliveryTime: '', fulfilment: 'Delivery', totalPrice: 0, payments: [], ...prefill,
  });
  const [deposit, setDeposit] = useState<number>(() => (prefill?.payments || []).reduce((s, p) => s + p.amount, 0));
  const [wa, setWa] = useState('');
  const [showWa, setShowWa] = useState(!!whatsapp);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  // price list fills the total until the user types a total themselves
  const [priceTouched, setPriceTouched] = useState(!!existing);
  const unit = findPrice(db, o);
  useEffect(() => {
    if (!priceTouched && unit) setO((p) => ({ ...p, totalPrice: unit * (p.quantity || 1) }));
  }, [unit, o.quantity, priceTouched]);
  // voice dictation and optional screenshot reading both just put text in the WhatsApp box
  const [listening, setListening] = useState(false);
  const stopVoice = useRef<(() => void) | null>(null);
  const [ocrMsg, setOcrMsg] = useState('');
  const imgRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => stopVoice.current?.(), []);
  const toggleVoice = () => {
    if (listening) { stopVoice.current?.(); return; }
    const base = wa.trim();
    setListening(true);
    stopVoice.current = startDictation(
      (text) => setWa(base ? base + ' ' + text : text),
      (err) => { setListening(false); stopVoice.current = null; if (err && err !== 'no-speech' && err !== 'aborted') ui.toast(err === 'not-allowed' ? 'Microphone is not allowed. Allow it in the browser, or type the message instead.' : 'Voice did not work just now. Please type the message instead.', { tone: 'warn' }); },
    );
  };
  const pickImage = async () => {
    if (!ocrConsented()) {
      const yes = await ui.confirm({ title: 'Read text from a screenshot?', body: `This needs a one-time download of about ${OCR_DOWNLOAD_MB} MB over the internet (it is kept on this device afterwards). The picture is read on your phone and is not uploaded. Download now?`, yes: `Yes, download ~${OCR_DOWNLOAD_MB} MB` });
      if (!yes) return;
    }
    imgRef.current?.click();
  };
  const readShot = async (file: File) => {
    setOcrMsg('Starting… the first time this downloads the reader.');
    try {
      const text = await readImageText(file, (pct, stage) => setOcrMsg(`${stage.charAt(0).toUpperCase() + stage.slice(1)}… ${pct}%`));
      rememberOcrConsent();
      if (!text) { setOcrMsg('No text found in that picture. Try a clearer screenshot, or type the message.'); return; }
      setWa((prev) => (prev.trim() ? prev.trim() + '\n' : '') + text);
      setOcrMsg('Text added. Please check it, then tap "Fill the form for me".');
    } catch {
      setOcrMsg('Could not read the picture (are you online?). Please paste or type the message instead.');
    }
  };
  const set = <K extends keyof Order>(k: K, v: Order[K]) => setO((p) => ({ ...p, [k]: v }));

  const pickCustomer = (name: string) => {
    set('customerName', name);
    const c = db.customers.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (c) setO((p) => ({ ...p, customerName: c.name, phone: p.phone || c.phone, address: p.address || c.address }));
  };
  const pickProduct = (name: string) => {
    const r = db.recipes.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (r) setO((p) => ({ ...p, productName: r.name, recipeId: r.id, category: r.category, totalPrice: p.totalPrice || r.sellingPrice * (p.quantity || 1) }));
    else setO((p) => ({ ...p, productName: name, recipeId: undefined }));
  };

  const fill = async () => {
    if (!wa.trim()) return;
    setBusy(true);
    const p: ParsedOrder = await parseOrder(wa, db);
    const f = orderFromParsed(p, db);
    setO((prev) => ({ ...prev, ...Object.fromEntries(Object.entries(f).filter(([k, v]) => k !== 'payments' && v !== '' && v !== undefined && v !== 0)) }));
    if (p.depositPaid) setDeposit(p.depositPaid);
    if (f.totalPrice) setPriceTouched(true);
    if (!o.customization && !p.customization) set('customization', wa.slice(0, 200));
    setNote(`${p.source === 'gemini' ? 'Filled with AI' : 'Filled from your message (works offline)'}${p.missing.length ? ` - please check: ${p.missing.join(', ')}` : ' - please check the details'}.`);
    setBusy(false);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!o.customerName?.trim() || !o.productName?.trim()) { ui.toast('Please add the customer name and the cake', { tone: 'warn' }); return; }
    if (existing) {
      updateOrder(existing.id, { ...o });
      ui.toast('Order updated');
      ui.open({ kind: 'order', id: existing.id });
      return;
    }
    const payments = deposit > 0 ? [{ id: `pay-${Date.now()}`, date: today(), amount: deposit, note: 'Deposit' }] : [];
    const created = addOrder({ ...(o as Order), customerName: o.customerName!.trim(), productName: o.productName!.trim(), payments, status: deposit > 0 ? 'confirmed' : 'pending' });
    ui.toast(`Order saved. Well done, ${db.settings.ownerName}!`);
    ui.open({ kind: 'order', id: created.id });
  };

  return (
    <Sheet title={existing ? 'Edit order' : 'New order'} onClose={ui.close} wide
      footer={<>
        <button form="order-form" type="submit" className="btn btn-primary flex-1">{existing ? 'Save changes' : 'Save order'}</button>
        <button className="btn" onClick={ui.close} type="button">Cancel</button>
      </>}>
      <form id="order-form" onSubmit={save} className="grid gap-3 sm:grid-cols-2">
        {!existing && (
          <div className="sm:col-span-2">
            {!showWa ? (
              <button type="button" className="btn w-full" onClick={() => setShowWa(true)}><ClipboardPaste size={20} /> Paste a WhatsApp message</button>
            ) : (
              <div className="card bg-surface2 grid gap-2">
                <Field label="Paste the customer's WhatsApp message here">
                  {(id) => <textarea id={id} rows={4} className="input" value={wa} onChange={(e) => setWa(e.target.value)} placeholder='e.g. "Hi, I am Sarah, 0772123456. I need a chocolate birthday cake 2kg for Saturday, write Happy Birthday Brenda. 120k, I sent 50k deposit"' />}
                </Field>
                <div className="flex flex-wrap gap-2">
                  {voiceSupported()
                    ? <button type="button" className={`btn ${listening ? 'btn-warn' : ''}`} aria-pressed={listening} onClick={toggleVoice}>{listening ? <><Square size={18} /> Stop listening</> : <><Mic size={18} /> Speak the order</>}</button>
                    : <span className="text-sm text-muted self-center">Voice typing is not available in this browser.</span>}
                  {ocrSupported() && <button type="button" className="btn" onClick={() => void pickImage()}><Camera size={18} /> Read a WhatsApp screenshot</button>}
                  <input ref={imgRef} type="file" accept="image/*" className="sr-only" aria-label="Choose a WhatsApp screenshot" onChange={(e) => { const f = e.target.files?.[0]; if (f) void readShot(f); e.target.value = ''; }} />
                </div>
                {listening && <p className="text-sm font-semibold" role="status">Listening… say the name, cake, size, date and price. Your browser may send the voice to its speech service.</p>}
                {ocrMsg && <p className="text-sm font-semibold text-link" role="status">{ocrMsg}</p>}
                <button type="button" className="btn btn-primary" disabled={busy || !wa.trim()} onClick={fill}><Sparkles size={20} /> {busy ? 'Reading…' : 'Fill the form for me'}</button>
                {note && <p className="text-sm font-semibold text-link" role="status">{note}</p>}
              </div>
            )}
          </div>
        )}
        <TextField label="Customer name *" value={o.customerName || ''} onChange={pickCustomer} list="cust-list" required />
        <TextField label="Phone" value={o.phone || ''} onChange={(v) => set('phone', v)} type="tel" inputMode="tel" placeholder="+256 7xx xxx xxx" />
        <TextField label="Cake / product *" value={o.productName || ''} onChange={pickProduct} list="prod-list" required className="sm:col-span-2" />
        <SelectField label="Category" value={o.category || ''} onChange={(v) => set('category', v)} options={db.settings.categories} />
        <TextField label="Size" value={o.size || ''} onChange={(v) => set('size', v)} placeholder="e.g. 2 kg, 10 inch, 3 tier" />
        <TextField label="Flavour" value={o.flavor || ''} onChange={(v) => set('flavor', v)} placeholder="e.g. Chocolate" />
        <NumberField label="How many" value={o.quantity || 1} onChange={(v) => set('quantity', Math.max(1, Math.round(v)))} />
        <Field label="Decoration / writing instructions" className="sm:col-span-2">
          {(id) => <textarea id={id} rows={2} className="input" value={o.customization || ''} onChange={(e) => set('customization', e.target.value)} />}
        </Field>
        <TextField label="Date needed" type="date" value={o.deliveryDate || ''} onChange={(v) => set('deliveryDate', v)} required />
        <TextField label="Time" type="time" value={o.deliveryTime || ''} onChange={(v) => set('deliveryTime', v)} />
        <SelectField label="Delivery or collection" value={o.fulfilment || 'Delivery'} onChange={(v) => set('fulfilment', v as Order['fulfilment'])} options={['Delivery', 'Collection']} />
        <TextField label="Address (for delivery)" value={o.address || ''} onChange={(v) => set('address', v)} />
        <NumberField label="Total price (UGX)" value={o.totalPrice || 0} onChange={(v) => { setPriceTouched(true); set('totalPrice', v); }} hint={unit ? (priceTouched ? `Price list says ${ugx(unit)} each (${ugx(unit * (o.quantity || 1))} in total).` : `From your price list: ${ugx(unit)} each. You can change it.`) : undefined} />
        {!existing && <NumberField label="Deposit paid (UGX)" value={deposit} onChange={setDeposit} />}
        {!existing && (
          <p className="sm:col-span-2 text-lg font-bold bg-surface2 rounded-xl p-3">
            Balance to pay: <span className={Math.max(0, (o.totalPrice || 0) - deposit) > 0 ? 'text-warnink' : 'text-okink'}>{ugx(Math.max(0, (o.totalPrice || 0) - deposit))}</span>
          </p>
        )}
        <datalist id="cust-list">{db.customers.map((c) => <option key={c.id} value={c.name} />)}</datalist>
        <datalist id="prod-list">{db.recipes.map((r) => <option key={r.id} value={r.name} />)}</datalist>
      </form>
    </Sheet>
  );
}
