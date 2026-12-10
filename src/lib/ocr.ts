/**
 * Optional screenshot-to-text. tesseract.js is loaded with a dynamic import, only when the user taps the button
 * and agrees to the download. Nothing here runs at start-up and nothing is uploaded: the picture is read in the browser.
 * The engine files (worker, wasm core, English language data) are fetched from the jsDelivr CDN on first use.
 */
export const OCR_DOWNLOAD_MB = 4; // measured: ~4.1 MB on the wire (worker 27 KB + core 1.1 MB + English data 2.9 MB)
export const ocrSupported = () => typeof WebAssembly !== 'undefined' && typeof Worker !== 'undefined';
const CONSENT_KEY = 'dzyn-ocr-consent';
export const ocrConsented = () => localStorage.getItem(CONSENT_KEY) === '1';
export const rememberOcrConsent = () => localStorage.setItem(CONSENT_KEY, '1');

export async function readImageText(file: Blob, onProgress?: (pct: number, stage: string) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, {
    logger: (m: { status: string; progress: number }) => onProgress?.(Math.round((m.progress || 0) * 100), m.status),
  });
  try {
    const { data } = await worker.recognize(file);
    return (data.text || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  } finally {
    await worker.terminate();
  }
}
