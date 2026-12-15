// CORE-007 (UI side): one character's drawing session. Points arrive in the SVG space of the character (y down, 1024 box)
// and are converted to the data space of the stroke templates (y up) before the core check.
import { checkStroke, type Point, type Stroke, type StrokeError } from '../core/writing.ts';

export const BASELINE = 900; // hanzi-writer-data: svg_y = 900 - data_y
export const toDataSpace = (pts: Point[]): Stroke => pts.map(([x, y]) => [x, BASELINE - y] as Point);

export interface StrokeAttempt { ok: boolean; reason?: StrokeError; next: number; done: boolean }
export function createWritingSession(medians: Stroke[]) {
  let next = 0; let mistakes = 0;
  return {
    get next() { return next; },
    get mistakes() { return mistakes; },
    get done() { return next >= medians.length; },
    attempt(svgPoints: Point[]): StrokeAttempt {
      if (next >= medians.length) return { ok: true, next, done: true };
      const r = checkStroke(medians, next, toDataSpace(svgPoints));
      if (r.ok) next++; else mistakes++;
      return r.ok ? { ok: true, next, done: next >= medians.length } : { ok: false, reason: r.reason, next, done: false };
    },
  };
}
export const STROKE_ERROR_TH: Record<StrokeError, string> = {
  'too-short': 'เส้นสั้นเกินไป ลากให้ยาวขึ้น', 'wrong-order': 'ลำดับขีดไม่ถูก ดูขีดที่ควรเขียนก่อน',
  'wrong-direction': 'ทิศทางการลากไม่ถูก', 'off-target': 'ตำแหน่งไม่ตรง ลองใหม่ให้ใกล้แบบมากขึ้น',
};
