import { useMemo, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Download, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { Empty, PageHeader, Tabs } from '../components/ui';
import { buildTasks, googleCalendarLink, toICS, type PlanTask } from '../lib/calendar';
import { stockNeeds } from '../lib/calc';
import { addDays, downloadFile, longDate, niceDate, parseISO, toISO, today, uid } from '../lib/format';
import { enabledReminders } from '../lib/reminders';

type Tab = 'plan' | 'calendar' | 'todo';

function TaskCard({ t }: { t: PlanTask }) {
  const ui = useUI();
  return (
    <li className="card !p-3 flex items-start gap-3">
      <span className={`mt-1 w-3 h-3 rounded-full shrink-0 ${t.kind === 'bake' ? 'bg-primary border border-onprimary' : 'bg-infoink'}`} aria-hidden />
      <button className="flex-1 text-left min-w-0" onClick={() => ui.open({ kind: 'order', id: t.orderId })}>
        <b className="block">{t.time ? `${t.time} · ` : ''}{t.title}</b>
        <span className="text-sm text-muted block">{t.detail}</span>
      </button>
      <a className="btn btn-sm shrink-0" href={googleCalendarLink(t)} target="_blank" rel="noreferrer" aria-label={`Add ${t.title} to Google Calendar`}><CalendarPlus size={18} /> <span className="hidden sm:inline">Google Calendar</span></a>
    </li>
  );
}

export default function Planner() {
  const { db } = useStore();
  const ui = useUI();
  const tab: Tab = (['plan', 'calendar', 'todo'] as string[]).includes(ui.sub) ? (ui.sub as Tab) : 'plan';
  const tasks = useMemo(() => buildTasks(db, db.orders), [db]);
  const t = today();
  const upcoming = tasks.filter((x) => x.date >= t);
  const overdueTasks = tasks.filter((x) => x.date < t && x.kind === 'bake');
  const byDay = new Map<string, PlanTask[]>();
  [...overdueTasks, ...upcoming].forEach((x) => byDay.set(x.date, [...(byDay.get(x.date) || []), x]));
  const needOrders = db.orders.filter((o) => (o.status === 'Pending' || o.status === 'Confirmed') && !o.stockDeducted);
  const needs = stockNeeds(db, needOrders);

  return (
    <div>
      <PageHeader title="Production Planner" sub="What to bake, when, and what you need"
        actions={<button className="btn btn-primary" disabled={!upcoming.length} onClick={() => downloadFile('dzyn-cakes-plan.ics', toICS(upcoming, db.settings.businessName), 'text/calendar')}><Download size={20} /> Export calendar (.ics)</button>} />
      <Tabs<Tab> value={tab} onChange={(x) => ui.go('planner', x === 'plan' ? '' : x)} tabs={[{ id: 'plan', label: 'Bake plan' }, { id: 'calendar', label: 'Calendar' }, { id: 'todo', label: 'To-do & reminders' }]} />
      {tab === 'plan' && (
        <div className="grid gap-4">
          {byDay.size === 0 ? <Empty text="Nothing to bake or deliver. Add an order to see your plan." /> : [...byDay.entries()].map(([day, list]) => (
            <section key={day}>
              <h2 className={`font-extrabold text-lg mb-2 ${day < t ? 'text-warnink' : ''}`}>{day < t ? `Was due ${niceDate(day)}` : niceDate(day)} <span className="text-sm font-semibold text-muted">{longDate(day)}</span></h2>
              <ul className="grid gap-2">{list.map((x) => <TaskCard key={x.id} t={x} />)}</ul>
            </section>
          ))}
          <section>
            <h2 className="font-extrabold text-lg mb-1">Ingredients needed for orders not yet started</h2>
            <p className="text-sm text-muted mb-2">Based on recipes. Shortages are in the warm colour.</p>
            {needs.length === 0 ? <p className="text-muted">No pending orders with recipes.</p> : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {needs.map((n) => (
                  <li key={n.itemId} className={`card !p-3 flex justify-between ${n.short > 0 ? '!bg-warn !border-warnline text-warnink' : ''}`}>
                    <b>{n.name}</b>
                    <span>need {Math.round(n.need * 100) / 100} {n.unit} · have {n.have}{n.short > 0 ? ` · short ${Math.round(n.short * 100) / 100}` : ' ✓'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      {tab === 'calendar' && <CalendarView tasks={tasks} />}
      {tab === 'todo' && <Todos />}
    </div>
  );
}

function CalendarView({ tasks }: { tasks: PlanTask[] }) {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [sel, setSel] = useState(today());
  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((first + days) / 7) * 7 }, (_, i) => i - first + 1);
  const key = (d: number) => toISO(new Date(month.getFullYear(), month.getMonth(), d));
  const selTasks = tasks.filter((x) => x.date === sel);
  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <button className="btn" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={22} /></button>
        <h2 className="font-extrabold text-lg">{month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
        <button className="btn" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={22} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-muted">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i}>{d}</div>)}</div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (d < 1 || d > days) return <div key={i} />;
          const k = key(d);
          const dayTasks = tasks.filter((x) => x.date === k);
          const bakes = dayTasks.filter((x) => x.kind === 'bake').length;
          const dels = dayTasks.filter((x) => x.kind === 'deliver').length;
          return (
            <button key={i} onClick={() => setSel(k)} aria-pressed={sel === k} aria-label={`${d} ${month.toLocaleDateString('en-GB', { month: 'long' })}: ${bakes} to bake, ${dels} deliveries`}
              className={`rounded-xl border min-h-14 p-1 flex flex-col items-center justify-start ${sel === k ? 'bg-primary text-onprimary border-primary' : 'bg-surface border-line'} ${k === today() ? 'ring-2 ring-link' : ''}`}>
              <span className="font-bold">{d}</span>
              <span className="flex gap-0.5 mt-0.5">
                {bakes > 0 && <span className="text-[10px] font-bold px-1 rounded bg-surface2 text-ink">{bakes}🎂</span>}
                {dels > 0 && <span className="text-[10px] font-bold px-1 rounded bg-info text-infoink">{dels}🚚</span>}
              </span>
            </button>
          );
        })}
      </div>
      <h3 className="font-extrabold">{longDate(sel)}</h3>
      {selTasks.length === 0 ? <p className="text-muted">Nothing planned for this day.</p> : <ul className="grid gap-2">{selTasks.map((x) => <TaskCard key={x.id} t={x} />)}</ul>}
    </div>
  );
}

function Todos() {
  const store = useStore();
  const ui = useUI();
  const [text, setText] = useState('');
  const [due, setDue] = useState('');
  const rem = enabledReminders(store.db);
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    store.upsert('todos', { id: uid('td'), text: text.trim(), done: false, due: due || undefined });
    setText(''); setDue('');
  };
  const todos = [...store.db.todos].sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9').localeCompare(b.due || '9'));
  return (
    <div className="grid gap-5">
      <section>
        <h2 className="font-extrabold text-lg mb-2">Reminders</h2>
        {rem.length === 0 ? <p className="text-muted">No reminders right now. 🌸</p> : (
          <ul className="grid gap-2">
            {rem.map((r) => (
              <li key={r.id}><button className={`card !p-3 w-full text-left ${r.urgent ? '!bg-warn !border-warnline text-warnink' : ''}`} onClick={() => ui.go(r.link.slice(1) as 'orders')}><b className="block">{r.title}</b><span className="text-sm">{r.detail}</span></button></li>
            ))}
          </ul>
        )}
        <p className="text-sm text-muted mt-2">Choose which reminders you want, and turn on phone alerts, in Settings.</p>
      </section>
      <section>
        <h2 className="font-extrabold text-lg mb-2">To-do list</h2>
        <form onSubmit={add} className="flex flex-wrap gap-2 mb-3">
          <input className="input flex-1 min-w-48" aria-label="New to-do" placeholder="e.g. Buy gold sprinkles" value={text} onChange={(e) => setText(e.target.value)} />
          <input className="input !w-auto" type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
          <button className="btn btn-primary" type="submit"><Plus size={20} /> Add</button>
        </form>
        {todos.length === 0 ? <p className="text-muted">Nothing on your list.</p> : (
          <ul className="grid gap-2">
            {todos.map((t) => (
              <li key={t.id} className="card !p-3 flex items-center gap-3">
                <input type="checkbox" className="w-7 h-7 accent-[var(--link)]" checked={t.done} onChange={() => store.upsert('todos', { ...t, done: !t.done })} aria-label={`Done: ${t.text}`} />
                <span className={`flex-1 ${t.done ? 'line-through text-muted' : ''}`}>{t.text}{t.due && <span className="block text-sm text-muted">{niceDate(t.due)}</span>}</span>
                <button className="btn btn-ghost !px-2" aria-label={`Delete ${t.text}`} onClick={() => store.remove('todos', t.id)}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

void addDays; void parseISO;
