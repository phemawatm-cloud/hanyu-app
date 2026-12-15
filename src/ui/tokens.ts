// Design tokens (DEC-059, DEC-060). Colours are checked against WCAG AA in tests/p3/design.test.ts (UI-002).
export const light = {
  paper: '#FAF6EE', card: '#F1EADB', ink: '#1F1B16', inkSoft: '#5B534A',
  accent: '#B3261E', onAccent: '#FFFFFF', good: '#2E6B3A', warn: '#7A5200', line: '#8C8173',
} as const;
export const dark = {
  paper: '#1A1714', card: '#26221D', ink: '#F3EDE1', inkSoft: '#BDB3A3',
  accent: '#E5604F', onAccent: '#1A1714', good: '#7FCB8D', warn: '#E3B04B', line: '#8C8173',
} as const;
export type Palette = { [K in keyof typeof light]: string };

export const font = {
  thai: 'system-ui, -apple-system, "Sarabun", "Noto Sans Thai", "Thonburi", sans-serif',
  han: '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif',
} as const;
export const scale = { xs: 13, sm: 15, base: 17, lg: 20, xl: 26, xxl: 34, hanBig: 72 } as const; // px
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48 } as const;
export const radius = { sm: 6, md: 12, lg: 20 } as const;
export const minTouch = 44; // px (UI-002)

const lin = (c: number) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
export function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
