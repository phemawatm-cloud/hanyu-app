// Pure functions that turn core results into screen data. Tested in Node (tests/p3).
import { lessonStatuses, nextLessonId, SKILLS } from '../core/curriculum.ts';
import type { Lesson, Progress, Skill } from '../core/ports.ts';
import { applyAnswer, dueQueue } from '../core/review.ts';
import { lessonSummary, progressSummary } from '../core/summary.ts';
import type { LessonCard, MapData, ProgressData, ReviewCard, SummaryData, TodayData, WordOutcome } from './types.ts';

export function todayData(lessons: Lesson[], progress: Progress, today: string): TodayData {
  const id = nextLessonId(lessons, progress);
  const next = lessons.find((l) => l.id === id);
  return { next: next && { id: next.id, title: next.title }, dueCount: dueQueue(progress.reviews, today).length, completed: progress.completedLessons.length, total: lessons.length };
}
/** "Nothing yet": no lesson done and nothing to review. The Today screen then shows its empty (welcome) state. */
export const isFreshStart = (d: TodayData) => d.completed === 0 && d.dueCount === 0;

export function mapData(lessons: Lesson[], progress: Progress): MapData {
  const st = lessonStatuses(lessons, progress);
  return { lessons: lessons.map((l): LessonCard => ({ id: l.id, title: l.title, status: st[l.id], wordCount: l.words.length, skills: lessonSummary(progress, l.id) })) };
}
export function progressData(lessons: Lesson[], progress: Progress, today: string): ProgressData {
  const s = progressSummary(progress, lessons);
  return { completed: s.completedLessons, total: s.totalLessons, skills: s.skills, dueCount: dueQueue(progress.reviews, today).length };
}
export function summaryData(lessons: Lesson[], progress: Progress, lessonId: string): SummaryData | undefined {
  const l = lessons.find((x) => x.id === lessonId);
  if (!l) return undefined;
  const idx = lessons.indexOf(l);
  return { lessonId, title: l.title, skills: lessonSummary(progress, lessonId), completed: progress.completedLessons.includes(lessonId), nextLessonId: lessons[idx + 1]?.id };
}
export function reviewCards(lessons: Lesson[], progress: Progress, today: string): ReviewCard[] {
  const words = new Map(lessons.flatMap((l) => l.words.map((w) => [w.id, w] as const)));
  return dueQueue(progress.reviews, today).flatMap((r) => {
    const w = words.get(r.wordId);
    return w ? [{ wordId: w.id, hanzi: w.hanzi, pinyin: w.pinyin, thai: w.thai, reviewed: w.reviewed }] : [];
  });
}
export const skillDone = (p: Progress, lessonId: string, s: Skill) => !!p.skillResults?.[lessonId]?.[s];
export const skillsLeft = (p: Progress, lessonId: string): Skill[] => SKILLS.filter((s) => !skillDone(p, lessonId, s));

/** DEC-062: every word answered in listening, speaking, reading or writing goes through the spaced-review rules. */
export const applyOutcomes = (reviews: Progress['reviews'], outcomes: WordOutcome[], today: string) =>
  outcomes.reduce((acc, o) => applyAnswer(acc, o.wordId, o.correct, today), reviews);
/** Writing practises characters; only a word that is a single character can be credited from it. */
export const wordIdByChar = (lesson: Lesson): Record<string, string> =>
  Object.fromEntries(lesson.words.filter((w) => [...w.hanzi].length === 1).map((w) => [w.hanzi, w.id]));
