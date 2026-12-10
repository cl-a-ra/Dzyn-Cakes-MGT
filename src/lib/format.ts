export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toISO(new Date());
export const addDays = (iso: string, n: number) => {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const parseISO = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const daysBetween = (a: string, b: string) => Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
export const monthKey = (iso: string) => iso.slice(0, 7);

export const ugx = (n: number) => `UGX ${Math.round(n || 0).toLocaleString('en-UG')}`;
export const num = (n: number) => Math.round((n || 0) * 100) / 100;

export function niceDate(iso?: string, withYear = false) {
  if (!iso) return '';
  const t = today();
  if (iso === t) return 'Today';
  if (iso === addDays(t, 1)) return 'Tomorrow';
  if (iso === addDays(t, -1)) return 'Yesterday';
  return parseISO(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) });
}
export const longDate = (iso: string) => parseISO(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const monthName = (key: string) => parseISO(key + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

export function greeting(name: string) {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const local = h < 12 ? 'Hope you slept well' : h < 17 ? 'Hope your day is going well' : 'Hope you had a lovely day';
  return { hello: `${part}, ${name || 'Mama'}`, local: `${local}! 🌸` };
}

export const cleanPhone = (p: string) => (p || '').replace(/[^\d+]/g, '');
/** wa.me needs digits only with country code */
export function waNumber(p: string) {
  let d = (p || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = '256' + d.slice(1);
  return d;
}

export function downloadFile(name: string, content: BlobPart, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function toCSV(rows: (string | number | undefined)[][]) {
  const esc = (v: string | number | undefined) => {
    const s = v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM so Excel opens UTF-8 correctly
  return '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
}
