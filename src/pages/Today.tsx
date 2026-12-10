import { Check, Phone } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { buildTasks, type PlanTask } from '../lib/calendar';
import { isOpen } from '../lib/calc';
import { longDate, today } from '../lib/format';
import { Empty } from '../components/ui';

/** Big, simple checklist: only today's bakes and deliveries (plus anything still undone from earlier days). */
export default function Today() {
  const { db, toggleTick } = useStore();
  const ui = useUI();
  const t = today();
  const tasks = buildTasks(db, db.orders.filter(isOpen)).filter((x) => x.date <= t);
  const key = (x: PlanTask) => `${x.id}:${x.date}`;
  const isDone = (x: PlanTask) => db.ticks.includes(key(x));
  const late = tasks.filter((x) => x.date < t && !isDone(x));
  const todays = tasks.filter((x) => x.date === t);
  const bakes = todays.filter((x) => x.kind === 'bake');
  const delivers = todays.filter((x) => x.kind === 'deliver');
  const total = todays.length + late.length;
  const left = [...todays, ...late].filter((x) => !isDone(x)).length;

  const Item = ({ x, tag }: { x: PlanTask; tag?: string }) => {
    const done = isDone(x);
    const o = db.orders.find((y) => y.id === x.orderId);
    return (
      <li className={`rounded-2xl border-2 p-4 flex gap-4 items-start ${done ? 'bg-ok border-transparent' : 'bg-surface border-line'}`}>
        <button role="checkbox" aria-checked={done} aria-label={`${done ? 'Untick' : 'Tick'}: ${x.title}`} onClick={() => toggleTick(key(x))}
          className={`shrink-0 w-14 h-14 rounded-xl border-4 flex items-center justify-center ${done ? 'bg-primary text-onprimary border-primary' : 'border-ink bg-bg'}`}>
          {done && <Check size={36} strokeWidth={4} />}
        </button>
        <div className="min-w-0 flex-1">
          <div className={`text-2xl font-extrabold leading-snug ${done ? 'line-through opacity-70' : ''}`}>{x.title}</div>
          <div className="text-xl">{x.time ? `${x.time} · ` : ''}{x.detail}</div>
          {tag && <div className="text-lg font-bold text-warnink">{tag}</div>}
          <div className="flex flex-wrap gap-2 mt-2">
            <button className="btn" onClick={() => ui.open({ kind: 'order', id: x.orderId })}>Open order</button>
            {x.kind === 'deliver' && o?.phone && <a className="btn" href={`tel:${o.phone}`}><Phone size={20} /> Call</a>}
          </div>
        </div>
      </li>
    );
  };
  const Group = ({ title, items, tag }: { title: string; items: PlanTask[]; tag?: string }) => items.length === 0 ? null : (
    <section aria-label={title}>
      <h2 className="text-3xl font-extrabold mb-3">{title}</h2>
      <ul className="grid gap-3">{items.map((x) => <Item key={key(x)} x={x} tag={tag ?? (x.date < t ? `From ${longDate(x.date)}` : undefined)} />)}</ul>
    </section>
  );

  return (
    <div className="grid gap-6 max-w-3xl">
      <div>
        <h1 className="text-4xl font-extrabold">Today</h1>
        <p className="text-2xl text-muted">{longDate(t)}</p>
        <p className="text-2xl font-bold mt-1" aria-live="polite">{total === 0 ? 'Nothing to do today.' : left === 0 ? 'All done. Well done! 🎉' : `${left} thing${left === 1 ? '' : 's'} left to do`}</p>
      </div>
      {total === 0 && (
        <Empty text="No bakes or deliveries today. Enjoy a calm day, or add an order." />
      )}
      <Group title="Still to do from before" items={late} />
      <Group title="To bake" items={bakes} />
      <Group title="To deliver or collect" items={delivers} />
      <div className="flex flex-wrap gap-3">
        <button className="btn btn-primary !text-xl !min-h-14" onClick={() => ui.open({ kind: 'newOrder' })}>New order</button>
        {!db.settings.simpleMode && <button className="btn !text-xl !min-h-14" onClick={() => ui.go('dashboard')}>See everything</button>}
      </div>
    </div>
  );
}
