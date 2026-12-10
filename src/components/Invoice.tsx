import { FolderDown, Printer, Share2 } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { repo } from '../lib/store/localRepository';
import { Sheet } from './ui';
import { balance, paid } from '../lib/calc';
import { longDate, today, ugx, uid } from '../lib/format';
import { receiptText, waLink } from '../lib/receipt';
import type { Order, Settings } from '../lib/types';

/** Printable invoice / receipt. Plain black-on-white so it prints and saves to PDF cleanly. */
export function InvoiceDoc({ o, s }: { o: Order; s: Settings }) {
  const bal = balance(o);
  return (
    <div className="print-sheet bg-white text-black p-6 rounded-xl border border-gray-200 max-w-2xl mx-auto" style={{ colorScheme: 'light' }}>
      <div className="flex justify-between items-start gap-4 border-b-2 border-pink-300 pb-3">
        <div>
          <div className="text-2xl font-extrabold">🎂 {s.businessName}</div>
          <div className="text-sm">{s.address}</div>
          <div className="text-sm">{s.phone}</div>
        </div>
        <div className="text-right">
          <div className="text-xl font-bold">{bal === 0 ? 'RECEIPT' : 'INVOICE'}</div>
          <div className="text-sm">No. {o.id}</div>
          <div className="text-sm">Ordered: {longDate(o.orderDate)}</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 py-3 text-sm">
        <div>
          <div className="font-bold uppercase text-xs text-gray-600">Billed to</div>
          <div className="font-semibold">{o.customerName}</div>
          <div>{o.phone}</div>
          {o.address && <div>{o.address}</div>}
        </div>
        <div className="text-right">
          <div className="font-bold uppercase text-xs text-gray-600">{o.fulfilment}</div>
          <div className="font-semibold">{longDate(o.deliveryDate)}</div>
          {o.deliveryTime && <div>{o.deliveryTime}</div>}
        </div>
      </div>
      <table className="w-full text-sm border-collapse">
        <thead><tr className="bg-pink-100 text-left"><th className="p-2">Item</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Amount</th></tr></thead>
        <tbody>
          <tr className="border-b border-gray-200 align-top">
            <td className="p-2">
              <div className="font-semibold">{o.productName}</div>
              <div className="text-gray-700">{[o.size, o.flavor].filter(Boolean).join(' · ')}</div>
              {o.customization && <div className="text-gray-700 italic">“{o.customization}”</div>}
            </td>
            <td className="p-2 text-right">{o.quantity}</td>
            <td className="p-2 text-right">{ugx(o.totalPrice)}</td>
          </tr>
        </tbody>
      </table>
      {o.payments.length > 0 && (
        <div className="mt-3 text-sm">
          <div className="font-bold uppercase text-xs text-gray-600 mb-1">Payments received</div>
          {o.payments.map((p) => <div key={p.id} className="flex justify-between"><span>{longDate(p.date)} {p.note ? `- ${p.note}` : ''}</span><span>{ugx(p.amount)}</span></div>)}
        </div>
      )}
      <div className="mt-4 ml-auto max-w-xs text-sm">
        <div className="flex justify-between py-1"><span>Total</span><span className="font-semibold">{ugx(o.totalPrice)}</span></div>
        <div className="flex justify-between py-1"><span>Paid</span><span>{ugx(paid(o))}</span></div>
        <div className="flex justify-between py-2 border-t-2 border-black text-lg font-extrabold"><span>Balance due</span><span>{ugx(bal)}</span></div>
      </div>
      <p className="text-center text-sm mt-6 text-gray-700">Webale nnyo for choosing {s.businessName}! 🌸</p>
    </div>
  );
}

export function InvoiceSheet({ id }: { id: string }) {
  const store = useStore();
  const { db } = store;
  const ui = useUI();
  const o = db.orders.find((x) => x.id === id);
  if (!o) return null;
  return (
    <Sheet title="Invoice / receipt" onClose={() => ui.open({ kind: 'order', id })} wide
      footer={<>
        <button className="btn btn-primary flex-1" onClick={() => ui.print(<InvoiceDoc o={o} s={db.settings} />)}><Printer size={20} /> Print / Save as PDF</button>
        <a className="btn flex-1" href={waLink(o, db.settings)} target="_blank" rel="noreferrer"><Share2 size={20} /> Send on WhatsApp</a>
        <button className="btn flex-1" onClick={async () => {
          const text = receiptText(o, db.settings).replace(/\*/g, '');
          const docId = uid('doc');
          await repo.putBlob(docId, new Blob([text], { type: 'text/plain' }));
          store.upsert('documents', { id: docId, title: `${balance(o) === 0 ? 'Receipt' : 'Invoice'} ${o.id} - ${o.customerName}.txt`, kind: balance(o) === 0 ? 'Receipt' : 'Invoice', mime: 'text/plain', date: today(), size: text.length });
          ui.toast('Saved in Finances → Documents');
        }}><FolderDown size={20} /> Save to documents</button>
      </>}>
      <InvoiceDoc o={o} s={db.settings} />
    </Sheet>
  );
}
