import { APP_NAME } from '../lib/brand';
import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useStore } from '../lib/store/store';
import { verifyPin } from '../lib/pin';

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { db } = useStore();
  const [pin, setPin] = useState('');
  const [bad, setBad] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (db.settings.pinHash && db.settings.pinSalt && (await verifyPin(pin, db.settings.pinSalt, db.settings.pinHash))) onUnlock();
    else { setBad(true); setPin(''); }
  };
  return (
    <div className="min-h-dvh flex items-center justify-center p-6 bg-bg">
      <form onSubmit={submit} className="card w-full max-w-sm text-center grid gap-4">
        <div className="mx-auto w-16 h-16 rounded-full bg-primary text-onprimary flex items-center justify-center"><Lock size={30} /></div>
        <h1 className="text-2xl font-extrabold">{APP_NAME}</h1>
        <p className="text-muted">Type your PIN to open the app</p>
        <input className="input text-center text-2xl tracking-[0.5em]" type="password" inputMode="numeric" autoComplete="off" autoFocus aria-label="PIN" value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 8)); setBad(false); }} />
        {bad && <p role="alert" className="font-semibold text-warnink">That PIN is not right. Try again.</p>}
        <button className="btn btn-primary" type="submit" disabled={pin.length < 4}>Open</button>
      </form>
    </div>
  );
}
