// CORE-011 (UI side): picks a fixed, spread-out set of questions for the final exam. Same input, same exam.
import type { Lesson, Word } from '../core/ports.ts';

export interface ExamPlan { listening: Word[]; speaking: Word[]; reading: Word[]; writing: Word[] }
export const EXAM_SIZE = { listening: 10, speaking: 5, reading: 10, writing: 5 } as const;

/** Spreads picks evenly over all words of all lessons so every part of the course is touched. */
function spread(words: Word[], count: number, offset: number): Word[] {
  if (words.length === 0) return [];
  const n = Math.min(count, words.length);
  const out: Word[] = [];
  for (let i = 0; i < n; i++) out.push(words[(Math.floor((i * words.length) / n) + offset) % words.length]);
  return [...new Map(out.map((w) => [w.id, w])).values()];
}
export function buildExam(lessons: Lesson[]): ExamPlan {
  const all = lessons.flatMap((l) => l.words);
  return {
    listening: spread(all, EXAM_SIZE.listening, 3),
    speaking: spread(all, EXAM_SIZE.speaking, 7),
    reading: spread(all, EXAM_SIZE.reading, 1),
    writing: spread(all.filter((w) => [...w.hanzi].length === 1), EXAM_SIZE.writing, 0),
  };
}
