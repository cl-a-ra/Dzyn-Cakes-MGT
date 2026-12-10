import { useEffect, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { useUI } from '../lib/ui';
import { repo } from '../lib/store/localRepository';
import { Empty, Sheet, TextField } from '../components/ui';
import { today, uid } from '../lib/format';
import type { GalleryItem } from '../lib/types';

/** Downscale so IndexedDB stays small on modest phones. */
async function shrink(file: File, max = 1280): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.82));
  } catch { return file; }
}

function Thumb({ id, alt, className = '' }: { id: string; alt: string; className?: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let u = '';
    repo.getBlob(id).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [id]);
  return url ? <img src={url} alt={alt} className={className} /> : <div className={`bg-surface2 ${className}`} />;
}

export default function Gallery() {
  const store = useStore();
  const ui = useUI();
  const [draft, setDraft] = useState<{ file: File; caption: string; tags: string } | null>(null);
  const [view, setView] = useState<GalleryItem | null>(null);
  const [filter, setFilter] = useState('');
  const items = store.db.gallery.filter((g) => !filter || g.tags.includes(filter));
  const tags = [...new Set(store.db.gallery.flatMap((g) => g.tags))];

  const save = async () => {
    if (!draft) return;
    const id = uid('gal');
    await repo.putBlob(id, await shrink(draft.file));
    store.upsert('gallery', { id, caption: draft.caption || 'Cake', tags: draft.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean), date: today() });
    setDraft(null);
    ui.toast('Photo added to your gallery 📸');
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center mb-4">
        <label className="btn btn-primary cursor-pointer">
          <ImagePlus size={20} /> Add a cake photo
          <input type="file" accept="image/*" className="sr-only" aria-label="Add a cake photo" onChange={(e) => { const f = e.target.files?.[0]; if (f) setDraft({ file: f, caption: '', tags: '' }); e.target.value = ''; }} />
        </label>
        {tags.map((t) => <button key={t} className={`btn btn-sm ${filter === t ? 'btn-primary' : ''}`} onClick={() => setFilter(filter === t ? '' : t)}>#{t}</button>)}
      </div>
      {items.length === 0 ? <Empty text="No photos yet. Add pictures of the cakes you are proud of." /> : (
        <ul className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {items.map((g) => (
            <li key={g.id}>
              <button className="card !p-0 overflow-hidden w-full text-left" onClick={() => setView(g)}>
                <Thumb id={g.id} alt={g.caption} className="w-full aspect-square object-cover" />
                <span className="block p-2 font-semibold">{g.caption}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {draft && (
        <Sheet title="New gallery photo" onClose={() => setDraft(null)} footer={<button className="btn btn-primary flex-1" onClick={save}>Save photo</button>}>
          <div className="grid gap-3">
            <TextField label="Caption" value={draft.caption} onChange={(v) => setDraft({ ...draft, caption: v })} placeholder="e.g. Pink rose wedding cake" />
            <TextField label="Tags (separate with commas)" value={draft.tags} onChange={(v) => setDraft({ ...draft, tags: v })} placeholder="wedding, roses, 3-tier" />
            <p className="text-sm text-muted">Photo: {draft.file.name}</p>
          </div>
        </Sheet>
      )}
      {view && (
        <Sheet title={view.caption} onClose={() => setView(null)} footer={
          <button className="btn btn-warn" onClick={() => { const tid = store.remove('gallery', view.id); setView(null); ui.toast('Photo moved to the recycle bin', { tone: 'info', action: tid ? { label: 'Undo', run: () => store.restore(tid) } : undefined }); }}><Trash2 size={18} /> Delete</button>}>
          <Thumb id={view.id} alt={view.caption} className="w-full rounded-2xl" />
          <p className="mt-2 text-muted">{view.tags.map((t) => `#${t}`).join(' ')}</p>
        </Sheet>
      )}
    </div>
  );
}
