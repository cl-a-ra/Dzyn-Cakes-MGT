import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Order } from './types';

export type ThemePref = 'light' | 'dark' | 'system';
export const FONT_STEPS = [1, 1.125, 1.25, 1.4];
const PREF_KEY = 'dzyn-ui';

interface Prefs { theme: ThemePref; font: number }
const readPrefs = (): Prefs => {
  try {
    const p = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
    return { theme: p.theme || 'light', font: typeof p.font === 'number' ? Math.min(3, Math.max(0, p.font)) : 1 };
  } catch { return { theme: 'light', font: 1 }; }
};
export function applyPrefs(p: Prefs = readPrefs()) {
  const dark = p.theme === 'dark' || (p.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.setProperty('--fs', String(FONT_STEPS[p.font]));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1b1517' : '#f3b3c1');
}

export const PAGES = [
  { id: 'today', label: 'Today' }, { id: 'dashboard', label: 'Dashboard' }, { id: 'orders', label: 'Orders' }, { id: 'inventory', label: 'Inventory' },
  { id: 'finances', label: 'Finances' }, { id: 'planner', label: 'Production Planner' }, { id: 'customers', label: 'Customers' },
  { id: 'suppliers', label: 'Suppliers' }, { id: 'reports', label: 'Reports' }, { id: 'settings', label: 'Settings' },
] as const;
/** pages kept in Simple mode (Settings stays reachable from the gear so the mode can be switched off) */
export const SIMPLE_PAGES: PageId[] = ['today', 'orders', 'finances'];
export type PageId = (typeof PAGES)[number]['id'];

export interface Toast { id: number; text: string; tone: 'ok' | 'warn' | 'info'; action?: { label: string; run: () => void } }

export type Overlay =
  | { kind: 'order'; id: string }
  | { kind: 'newOrder'; prefill?: Partial<Order>; whatsapp?: boolean }
  | { kind: 'editOrder'; id: string }
  | { kind: 'expense' }
  | { kind: 'invoice'; id: string }
  | { kind: 'customer'; id: string }
  | null;

interface UI {
  prefs: Prefs;
  setTheme(t: ThemePref): void;
  toggleTheme(): void;
  bumpFont(d: -1 | 0 | 1): void;
  page: PageId;
  sub: string;
  go(p: PageId, sub?: string): void;
  toast(text: string, opts?: { tone?: Toast['tone']; action?: Toast['action']; ms?: number }): void;
  toasts: Toast[];
  dismiss(id: number): void;
  overlay: Overlay;
  open(o: Overlay): void;
  close(): void;
  printNode: React.ReactNode;
  print(node: React.ReactNode): void;
  confirm(opts: { title: string; body: string; yes: string }): Promise<boolean>;
  confirmState: null | { title: string; body: string; yes: string; resolve(v: boolean): void };
  searchOpen: boolean;
  setSearchOpen(v: boolean): void;
}

const Ctx = createContext<UI | null>(null);
export const useUI = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('UIProvider missing');
  return c;
};

const hashParts = () => location.hash.replace(/^#\/?/, '').split('/');
const pageFromHash = (): PageId => {
  const h = hashParts()[0] as PageId;
  return PAGES.some((p) => p.id === h) ? h : 'today';
};
const subFromHash = () => hashParts()[1] || '';

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(readPrefs);
  const [page, setPage] = useState<PageId>(pageFromHash);
  const [sub, setSub] = useState<string>(subFromHash);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [printNode, setPrintNode] = useState<React.ReactNode>(null);
  const [confirmState, setConfirmState] = useState<UI['confirmState']>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    applyPrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    const on = () => { setPage(pageFromHash()); setSub(subFromHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    if (!printNode) return;
    const t = setTimeout(() => window.print(), 150);
    const done = () => setPrintNode(null);
    window.addEventListener('afterprint', done);
    return () => { clearTimeout(t); window.removeEventListener('afterprint', done); };
  }, [printNode]);

  const toast = useCallback<UI['toast']>((text, opts = {}) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone: opts.tone || 'ok', action: opts.action }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), opts.ms || (opts.action ? 8000 : 4500));
  }, []);

  const value = useMemo<UI>(() => ({
    prefs,
    setTheme: (theme) => setPrefs((p) => ({ ...p, theme })),
    toggleTheme: () => setPrefs((p) => ({ ...p, theme: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark' })),
    bumpFont: (d) => setPrefs((p) => ({ ...p, font: d === 0 ? 1 : Math.min(3, Math.max(0, p.font + d)) })),
    page, sub,
    go: (p, s) => { location.hash = `/${p}${s ? '/' + s : ''}`; setOverlay(null); },
    toast, toasts,
    dismiss: (id) => setToasts((t) => t.filter((x) => x.id !== id)),
    overlay, open: setOverlay, close: () => setOverlay(null),
    printNode, print: (n) => setPrintNode(n),
    confirm: (o) => new Promise<boolean>((resolve) => setConfirmState({ ...o, resolve: (v) => { setConfirmState(null); resolve(v); } })),
    confirmState, searchOpen, setSearchOpen,
  }), [prefs, page, sub, toast, toasts, overlay, printNode, confirmState, searchOpen]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
