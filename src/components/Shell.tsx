import { APP_NAME } from '../lib/brand';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BarChart3, CheckSquare, CalendarDays, Cake, ClipboardList, Home, MoreHorizontal, Moon, Package, Plus, Receipt, Search as SearchIcon, Settings as Cog, Sun, Truck, Users, Wallet, X } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { PAGES, SIMPLE_PAGES, useUI, type PageId } from '../lib/ui';
import { SearchBox } from './SearchBox';
import { ConfirmDialog, Sheet } from './ui';
import { OrderForm } from './OrderForm';
import { OrderDetail } from './OrderDetail';
import { InvoiceSheet } from './Invoice';
import { ExpenseForm } from './ExpenseForm';
import { CustomerSheet } from './CustomerSheet';
import { enabledReminders, pushReminders } from '../lib/reminders';

const ICONS: Record<PageId, React.ReactNode> = {
  today: <CheckSquare size={24} />, dashboard: <Home size={24} />, orders: <ClipboardList size={24} />, inventory: <Package size={24} />, finances: <Wallet size={24} />,
  planner: <CalendarDays size={24} />, customers: <Users size={24} />, suppliers: <Truck size={24} />, reports: <BarChart3 size={24} />, settings: <Cog size={24} />,
};
const FULL_MAIN: PageId[] = ['today', 'orders', 'inventory', 'finances'];

export function FontControl() {
  const ui = useUI();
  return (
    <div className="flex items-center rounded-xl border border-line bg-surface" role="group" aria-label="Text size">
      <button className="btn btn-ghost !min-h-11 !min-w-11 !px-0 text-sm" aria-label="Smaller text" onClick={() => ui.bumpFont(-1)}>A-</button>
      <button className="btn btn-ghost !min-h-11 !min-w-11 !px-0" aria-label="Normal text size" onClick={() => ui.bumpFont(0)}>A</button>
      <button className="btn btn-ghost !min-h-11 !min-w-11 !px-0 text-xl" aria-label="Bigger text" onClick={() => ui.bumpFont(1)}>A+</button>
    </div>
  );
}

export function ThemeToggle() {
  const ui = useUI();
  const dark = document.documentElement.dataset.theme === 'dark';
  return (
    <button className="btn !min-h-11 !min-w-11 !px-0" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={ui.toggleTheme}>
      {dark ? <Sun size={22} /> : <Moon size={22} />}
    </button>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const store = useStore();
  const { db } = store;
  const ui = useUI();
  const simple = !!db.settings.simpleMode;
  const MAIN = simple ? SIMPLE_PAGES : FULL_MAIN;
  const pages = simple ? PAGES.filter((p) => SIMPLE_PAGES.includes(p.id)) : PAGES;
  const [more, setMore] = useState(false);
  const [add, setAdd] = useState(false);
  const reminded = useRef(false);

  // gentle restock reminder, once per session
  useEffect(() => {
    if (reminded.current || !store.ready) return;
    reminded.current = true;
    const low = db.inventory.filter((i) => i.quantity <= i.minThreshold);
    if (low.length && db.settings.notify.lowStock) {
      setTimeout(() => ui.toast(`Gentle reminder: ${low.slice(0, 2).map((i) => i.name).join(' and ')}${low.length > 2 ? ` and ${low.length - 2} more` : ''} ${low.length === 1 ? 'is' : 'are'} running low.`, { tone: 'warn', ms: 7000, action: { label: 'See stock', run: () => ui.go('inventory') } }), 1200);
    }
  }, [store.ready, db, ui]);

  // browser notifications while the app is open (and on every open)
  const dbRef = useRef(db);
  dbRef.current = db;
  useEffect(() => {
    if (!store.ready) return;
    void pushReminders(dbRef.current);
    const t = setInterval(() => void pushReminders(dbRef.current), 30 * 60 * 1000);
    return () => clearInterval(t);
  }, [store.ready]);

  const alerts = enabledReminders(db).filter((r) => r.urgent).length;
  const printRoot = document.getElementById('print-root');
  const ov = ui.overlay;

  const NavBtn = ({ id }: { id: PageId }) => {
    const label = PAGES.find((p) => p.id === id)!.label;
    const on = ui.page === id;
    return (
      <button onClick={() => { ui.go(id); setMore(false); }} aria-current={on ? 'page' : undefined}
        className={`flex items-center gap-3 rounded-xl px-3 min-h-12 w-full text-left font-semibold ${on ? 'bg-primary text-onprimary' : 'hover:bg-surface2'}`}>
        {ICONS[id]} {label}
      </button>
    );
  };

  return (
    <div className="min-h-dvh lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-line bg-surface p-4 gap-1 sticky top-0 h-dvh overflow-y-auto">
        <div className="flex items-center gap-2 px-2 pb-4">
          <span className="w-10 h-10 rounded-xl bg-primary text-onprimary flex items-center justify-center"><Cake size={24} /></span>
          <span className="font-extrabold text-lg leading-tight">{APP_NAME}</span>
        </div>
        <nav aria-label="Main" className="grid gap-1">{pages.map((p) => <NavBtn key={p.id} id={p.id} />)}</nav>
        <div className="mt-auto"><p className="text-xs text-muted px-2">Works offline · saved on this device</p></div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-bg/95 backdrop-blur border-b border-line px-3 py-2 flex items-center gap-2">
          <div className="lg:hidden flex items-center gap-2 mr-auto min-w-0">
            <span className="w-9 h-9 rounded-xl bg-primary text-onprimary flex items-center justify-center shrink-0"><Cake size={20} /></span>
            <span className="font-extrabold truncate hidden min-[420px]:inline">{APP_NAME}</span>
          </div>
          <div className="hidden md:block flex-1 max-w-xl"><SearchBox /></div>
          <div className="hidden lg:block flex-1" />
          <button className="md:hidden btn !min-h-11 !min-w-11 !px-0" aria-label="Search" onClick={() => ui.setSearchOpen(!ui.searchOpen)}><SearchIcon size={22} /></button>
          <FontControl />
          {simple && <button className="btn !min-h-11 !min-w-11 !px-0" aria-label="Settings" onClick={() => ui.go('settings')}><Cog size={22} /></button>}
          <ThemeToggle />
          <button className="hidden xl:inline-flex btn" onClick={() => ui.open({ kind: 'expense' })}><Receipt size={20} /> Add expense</button>
          <button className="hidden sm:inline-flex btn btn-primary" onClick={() => ui.open({ kind: 'newOrder' })}><Plus size={20} /> New order</button>
        </header>
        {ui.searchOpen && <div className="md:hidden p-3 border-b border-line bg-surface"><SearchBox compact /></div>}

        <main className="flex-1 p-4 sm:p-6 pb-40 lg:pb-10 max-w-6xl w-full mx-auto">{children}</main>
      </div>

      {/* Quick add */}
      <div className="fixed right-4 bottom-24 z-30 flex flex-col items-end gap-2 sm:hidden">
        {add && (
          <div className="card !p-2 grid gap-1 w-56">
            <button className="btn btn-primary" onClick={() => { setAdd(false); ui.open({ kind: 'newOrder' }); }}><Cake size={20} /> New order</button>
            <button className="btn" onClick={() => { setAdd(false); ui.open({ kind: 'newOrder', whatsapp: true }); }}>Paste WhatsApp</button>
            <button className="btn" onClick={() => { setAdd(false); ui.open({ kind: 'expense' }); }}><Receipt size={20} /> Add expense</button>
          </div>
        )}
        <button className="btn btn-primary !rounded-full !min-h-14 !min-w-14 !px-0" aria-label={add ? 'Close menu' : 'Add order or expense'} aria-expanded={add} onClick={() => setAdd(!add)}>
          {add ? <X size={26} /> : <Plus size={28} />}
        </button>
      </div>

      {/* Phone bottom bar */}
      <nav aria-label="Main" className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-line grid pb-[env(safe-area-inset-bottom)]" style={{ gridTemplateColumns: `repeat(${MAIN.length + (simple ? 0 : 1)}, minmax(0, 1fr))` }}>
        {MAIN.map((id) => {
          const on = ui.page === id;
          return (
            <button key={id} onClick={() => ui.go(id)} aria-current={on ? 'page' : undefined} className="relative flex flex-col items-center justify-center gap-0.5 min-h-16 py-1 text-xs font-bold">
              <span className={`rounded-full px-4 py-1 ${on ? 'bg-primary text-onprimary' : ''}`}>{ICONS[id]}</span>
              {PAGES.find((p) => p.id === id)!.label}
              {id === 'today' && alerts > 0 && <span className="absolute top-1 right-[22%] bg-warnink text-bg rounded-full text-[10px] min-w-4 h-4 px-1 flex items-center justify-center">{alerts}</span>}
            </button>
          );
        })}
        {!simple && <button onClick={() => setMore(true)} className="flex flex-col items-center justify-center gap-0.5 min-h-16 py-1 text-xs font-bold" aria-haspopup="dialog">
          <span className={`rounded-full px-4 py-1 ${!MAIN.includes(ui.page) ? 'bg-primary text-onprimary' : ''}`}><MoreHorizontal size={24} /></span>More
        </button>}
      </nav>

      {more && (
        <Sheet title="More" onClose={() => setMore(false)}>
          <nav className="grid gap-1" aria-label="More pages">{PAGES.filter((p) => !MAIN.includes(p.id)).map((p) => <NavBtn key={p.id} id={p.id} />)}</nav>
        </Sheet>
      )}

      {ov?.kind === 'newOrder' && <OrderForm prefill={ov.prefill} whatsapp={ov.whatsapp} />}
      {ov?.kind === 'editOrder' && <OrderForm editId={ov.id} />}
      {ov?.kind === 'order' && <OrderDetail id={ov.id} />}
      {ov?.kind === 'invoice' && <InvoiceSheet id={ov.id} />}
      {ov?.kind === 'expense' && <ExpenseForm />}
      {ov?.kind === 'customer' && <CustomerSheet id={ov.id} />}
      {ui.confirmState && <ConfirmDialog title={ui.confirmState.title} body={ui.confirmState.body} yes={ui.confirmState.yes} onResolve={ui.confirmState.resolve} />}

      {/* Toasts */}
      <div className="fixed z-[60] left-3 right-3 bottom-24 lg:bottom-6 lg:left-auto lg:right-6 lg:w-96 grid gap-2 pointer-events-none" aria-live="polite">
        {ui.toasts.map((t) => (
          <div key={t.id} role="status" className={`pointer-events-auto rounded-2xl border p-3 flex items-center gap-3 font-semibold ${t.tone === 'warn' ? 'bg-warn text-warnink border-warnline' : t.tone === 'info' ? 'bg-surface text-ink border-line' : 'bg-ok text-okink border-transparent'}`}>
            <span className="flex-1">{t.text}</span>
            {t.action && <button className="btn btn-sm shrink-0" onClick={() => { t.action!.run(); ui.dismiss(t.id); }}>{t.action.label}</button>}
            <button className="shrink-0 min-w-10 min-h-10 flex items-center justify-center" aria-label="Dismiss" onClick={() => ui.dismiss(t.id)}><X size={18} /></button>
          </div>
        ))}
      </div>

      {printRoot && ui.printNode && createPortal(ui.printNode, printRoot)}
    </div>
  );
}
