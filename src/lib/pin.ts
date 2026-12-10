const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

export function newSalt() {
  return hex(crypto.getRandomValues(new Uint8Array(16)).buffer as ArrayBuffer);
}
export async function hashPin(pin: string, salt: string) {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  return hex(await crypto.subtle.digest('SHA-256', data));
}
export async function verifyPin(pin: string, salt: string, hash: string) {
  return (await hashPin(pin, salt)) === hash;
}
