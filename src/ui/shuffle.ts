// Core puts the right answer first and lists questions in lesson order. The screens reshuffle both, with a new random seed
// for every attempt, so neither the answer position nor the question order can be learned by heart. The same seed gives the same order.
export function randomSeed(): string {
  const a = new Uint32Array(2); crypto.getRandomValues(a); return `${a[0].toString(36)}${a[1].toString(36)}`;
}
function hash(text: string): number { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
export function shuffled<T>(items: T[], seed: string): T[] {
  const out = [...items]; let s = hash(seed) || 1;
  for (let i = out.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
