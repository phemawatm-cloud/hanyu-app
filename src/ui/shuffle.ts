// Core puts the right answer first. The screens show options in a fixed, id-seeded order so the answer is not always the top choice.
function hash(text: string): number { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
export function shuffled<T>(items: T[], seed: string): T[] {
  const out = [...items]; let s = hash(seed) || 1;
  for (let i = out.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
