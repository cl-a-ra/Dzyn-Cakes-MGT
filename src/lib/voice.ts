/** Minimal typing for the browser Web Speech API (not in every TypeScript DOM lib). */
interface SRResult { isFinal: boolean; 0: { transcript: string } }
interface SREvent { resultIndex: number; results: ArrayLike<SRResult> }
export interface Recognizer {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void;
}

export const voiceSupported = () => typeof window !== 'undefined' && !!((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition);

/**
 * Start dictation. `onText` gets the full transcript so far (final + interim) for this session.
 * Returns a stop function. English only.
 */
export function startDictation(onText: (text: string, final: boolean) => void, onDone: (error?: string) => void): () => void {
  const w = window as unknown as Record<string, new () => Recognizer>;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  const r = new Ctor();
  r.lang = 'en-GB';
  r.continuous = true;
  r.interimResults = true;
  let err: string | undefined;
  r.onresult = (e) => {
    let text = '';
    let final = true;
    for (let i = 0; i < e.results.length; i++) { text += e.results[i][0].transcript + ' '; if (!e.results[i].isFinal) final = false; }
    onText(text.trim(), final);
  };
  r.onerror = (e) => { err = e.error; };
  r.onend = () => onDone(err);
  r.start();
  return () => r.stop();
}
