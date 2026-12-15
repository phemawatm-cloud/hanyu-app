// CORE-001 (coverage) and CORE-002 (lesson order, status, unlocking, completion).
import type { Lesson, Progress, Skill, SkillResult } from './ports.ts';

export const SKILLS: readonly Skill[] = ['listening', 'speaking', 'reading', 'writing'];
export type LessonStatus = 'locked' | 'open' | 'done';

/** CORE-001: official hanzi that no lesson teaches. The real list is compared in P2. */
export function missingWords(official: string[], lessons: Lesson[]): string[] {
  const taught = new Set(lessons.flatMap((l) => l.words.map((w) => w.hanzi)));
  return official.filter((h) => !taught.has(h));
}

/** CORE-002: shape problems (lesson count, duplicate lesson or word ids). Empty list means fine. */
export function curriculumIssues(lessons: Lesson[], expectedLessons = 15): string[] {
  const issues: string[] = [];
  if (lessons.length !== expectedLessons) issues.push(`expected ${expectedLessons} lessons, got ${lessons.length}`);
  const seen = new Set<string>();
  for (const l of lessons) {
    if (seen.has(l.id)) issues.push(`duplicate lesson id ${l.id}`);
    seen.add(l.id);
  }
  const words = new Set<string>();
  for (const w of lessons.flatMap((l) => l.words)) {
    if (words.has(w.id)) issues.push(`duplicate word id ${w.id}`);
    words.add(w.id);
  }
  return issues;
}

/** A lesson is done when it is recorded as completed; open when it is the first or the one before it is done. */
export function lessonStatuses(lessons: Lesson[], progress: Progress): Record<string, LessonStatus> {
  const done = new Set(progress.completedLessons);
  const out: Record<string, LessonStatus> = {};
  lessons.forEach((l, i) => {
    out[l.id] = done.has(l.id) ? 'done' : i === 0 || done.has(lessons[i - 1].id) ? 'open' : 'locked';
  });
  return out;
}

export function nextLessonId(lessons: Lesson[], progress: Progress): string | undefined {
  const st = lessonStatuses(lessons, progress);
  return lessons.find((l) => st[l.id] === 'open')?.id;
}

/**
 * Records the latest attempt of one skill in one lesson (DEC-051).
 * The lesson becomes completed once all four skills have a result. Locked lessons are refused.
 */
export function recordSkillResult(
  lessons: Lesson[], progress: Progress, lessonId: string, skill: Skill, result: SkillResult,
): Progress {
  if (!lessons.some((l) => l.id === lessonId)) throw new Error(`unknown lesson ${lessonId}`);
  if (lessonStatuses(lessons, progress)[lessonId] === 'locked') throw new Error(`lesson ${lessonId} is locked`);
  if (!(result.total > 0) || result.correct < 0 || result.correct > result.total) throw new Error('invalid result');
  const next: Progress = structuredClone(progress);
  next.skillResults ??= {};
  next.skillResults[lessonId] = { ...next.skillResults[lessonId], [skill]: { ...result } };
  const finished = SKILLS.every((s) => next.skillResults![lessonId][s] !== undefined);
  if (finished && !next.completedLessons.includes(lessonId)) next.completedLessons.push(lessonId);
  return next;
}
