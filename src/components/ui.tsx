import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import type { OrderStatus } from '../lib/types';
import { useStore } from '../lib/store/store';
import { statusName } from '../lib/status';

export function Sheet({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className={`relative bg-bg border border-line w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'} max-h-[94dvh] sm:max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl`}>
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line">
          <h2 className="text-xl font-bold">{title}</h2>
          <button className="btn btn-ghost !min-h-12 !min-w-12 !px-0" onClick={onClose} aria-label="Close"><X size={24} /></button>
        </div>
        <div className="overflow-y-auto p-4 flex-1">{children}</div>
        {footer && <div className="p-3 border-t border-line bg-surface rounded-b-3xl flex gap-2 flex-wrap">{footer}</div>}
      </div>
    </div>
  );
}

export function Field({ label, children, hint, className = '' }: { label: string; children: (id: string) => React.ReactNode; hint?: string; className?: string }) {
  const id = useId();
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>{label}</label>
      {children(id)}
      {hint && <p className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  );
}

export function TextField({ label, value, onChange, type = 'text', placeholder, list, required, inputMode, className, hint }: {
  label: string; value: string | number; onChange: (v: string) => void; type?: string; placeholder?: string; list?: string; required?: boolean;
  inputMode?: 'numeric' | 'tel' | 'text' | 'decimal'; className?: string; hint?: string;
}) {
  return (
    <Field label={label} className={className} hint={hint}>
      {(id) => <input id={id} className="input" type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} list={list} required={required} inputMode={inputMode} />}
    </Field>
  );
}

export function NumberField({ label, value, onChange, className, hint, step }: { label: string; value: number; onChange: (v: number) => void; className?: string; hint?: string; step?: string }) {
  return (
    <Field label={label} className={className} hint={hint}>
      {(id) => <input id={id} className="input" type="number" inputMode="decimal" min={0} step={step || 'any'} value={Number.isFinite(value) ? value : ''} onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))} onFocus={(e) => e.target.select()} />}
    </Field>
  );
}

export function SelectField({ label, value, onChange, options, className }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] | string[]; className?: string }) {
  const opts = (options as (string | { value: string; label: string })[]).map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  return (
    <Field label={label} className={className}>
      {(id) => (
        <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
          {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Field>
  );
}

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">{title}</h1>
        {sub && <p className="text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex gap-2 flex-wrap">{actions}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: string }[] }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto hide-scroll mb-4 -mx-1 px-1">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className="tab" onClick={() => onChange(t.id)}>{t.label}</button>
      ))}
    </div>
  );
}

export function Empty({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="card text-center text-muted py-8">
      <p className="mb-3">{text}</p>
      {children}
    </div>
  );
}

export function Stat({ label, value, tone, sub }: { label: string; value: string; tone?: 'warn' | 'ok'; sub?: string }) {
  const c = tone === 'warn' ? 'bg-warn text-warnink border-warnline' : tone === 'ok' ? 'bg-ok text-okink border-transparent' : 'bg-surface border-line';
  return (
    <div className={`rounded-2xl border p-4 ${c}`}>
      <div className="text-sm font-semibold opacity-80">{label}</div>
      <div className="text-xl sm:text-2xl font-extrabold break-words">{value}</div>
      {sub && <div className="text-xs opacity-80">{sub}</div>}
    </div>
  );
}

const STATUS_CLS: Record<string, string> = {
  pending: 'badge', confirmed: 'badge badge-info', preparing: 'badge badge-primary', ready: 'badge badge-ok', delivered: 'badge badge-ok', cancelled: 'badge badge-warn',
};
export const StatusBadge = ({ status }: { status: OrderStatus }) => {
  const { db } = useStore();
  return <span className={STATUS_CLS[status] || 'badge'}>{statusName(db.settings, status)}</span>;
};

export function ConfirmDialog({ title, body, yes, onResolve }: { title: string; body: string; yes: string; onResolve: (v: boolean) => void }) {
  return (
    <Sheet title={title} onClose={() => onResolve(false)} footer={<>
      <button className="btn btn-warn flex-1" onClick={() => onResolve(true)}>{yes}</button>
      <button className="btn flex-1" onClick={() => onResolve(false)}>Cancel</button>
    </>}>
      <p>{body}</p>
    </Sheet>
  );
}
