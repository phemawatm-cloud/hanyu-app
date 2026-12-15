// CORE-007: check stroke order and direction of finger or mouse strokes against template strokes.
// Templates and user strokes must use the same coordinate space (the UI converts; hanzi-writer-data medians are 1024 wide).
export type Point = [number, number];
export type Stroke = Point[];
export type StrokeError = 'too-short' | 'wrong-order' | 'wrong-direction' | 'off-target';
export type StrokeCheck = { ok: true } | { ok: false; reason: StrokeError };

export const DIRECTION_TOLERANCE_DEG = 45; // DEC-050
// Tunable defaults (not set by the owner): how close the ends must be, and the shortest stroke that counts.
export const DEFAULT_BOX = 1024;
export const MATCH_RADIUS_RATIO = 0.25;
export const MIN_LENGTH_RATIO = 0.05;

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const ends = (s: Stroke): [Point, Point] => [s[0], s[s.length - 1]];

function angleBetween(a: Stroke, b: Stroke): number {
  const [a0, a1] = ends(a); const [b0, b1] = ends(b);
  const d = Math.abs(Math.atan2(a1[1] - a0[1], a1[0] - a0[0]) - Math.atan2(b1[1] - b0[1], b1[0] - b0[0]));
  return (Math.min(d, 2 * Math.PI - d) * 180) / Math.PI;
}

export function checkStroke(templates: Stroke[], next: number, user: Stroke, box = DEFAULT_BOX): StrokeCheck {
  if (next < 0 || next >= templates.length) throw new Error('no stroke left to check');
  const [u0, u1] = user.length >= 2 ? ends(user) : [user[0], user[0]];
  if (user.length < 2 || dist(u0, u1) < box * MIN_LENGTH_RATIO) return { ok: false, reason: 'too-short' };
  const radius = box * MATCH_RADIUS_RATIO;
  const near = (t: Stroke) => dist(u0, ends(t)[0]) <= radius && dist(u1, ends(t)[1]) <= radius;
  const dirOk = (t: Stroke) => angleBetween(user, t) <= DIRECTION_TOLERANCE_DEG;
  const cur = templates[next];
  if (near(cur) && dirOk(cur)) return { ok: true };
  for (let k = next + 1; k < templates.length; k++) if (near(templates[k]) && dirOk(templates[k])) return { ok: false, reason: 'wrong-order' };
  if (!dirOk(cur)) return { ok: false, reason: 'wrong-direction' };
  return { ok: false, reason: 'off-target' };
}

/** Runs the learner's strokes in the order drawn; stops at the first wrong one. */
export function checkCharacter(templates: Stroke[], userStrokes: Stroke[], box = DEFAULT_BOX) {
  for (let i = 0; i < userStrokes.length; i++) {
    if (i >= templates.length) return { passed: false as const, strokeIndex: i, reason: 'off-target' as StrokeError };
    const r = checkStroke(templates, i, userStrokes[i], box);
    if (!r.ok) return { passed: false as const, strokeIndex: i, reason: r.reason };
  }
  return userStrokes.length === templates.length ? { passed: true as const } : { passed: false as const, strokeIndex: userStrokes.length, reason: 'too-short' as StrokeError };
}

/** Hint: the template path of the next stroke to draw, or undefined when the character is complete. */
export const hint = (templates: Stroke[], next: number): Stroke | undefined => templates[next];
