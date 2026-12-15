// CORE-004: reading exercises (see hanzi, pick the Thai meaning) and the pinyin / Thai display switches.
import type { Lesson, SkillResult } from './ports.ts';

export interface ReadingItem { id: string; wordId: string; hanzi: string; options: { id: string; label: string }[]; answerId: string }
export interface ReadingView { showPinyin: boolean; showThai: boolean }

export const defaultReadingView: ReadingView = { showPinyin: true, showThai: true };

/** What the learner sees for a word under the current switches. */
export function readingDisplay(word: { hanzi: string; pinyin: string; thai: string }, view: ReadingView) {
  return { hanzi: word.hanzi, pinyin: view.showPinyin ? word.pinyin : undefined, thai: view.showThai ? word.thai : undefined };
}

export function readingExercise(lesson: Lesson): ReadingItem[] {
  const words = lesson.words;
  return words.map((w, i) => {
    const picks = [w];
    for (let k = 1; k < words.length && picks.length < 4; k++) {
      const c = words[(i + k) % words.length];
      if (!picks.some((p) => p.thai === c.thai)) picks.push(c);
    }
    return {
      id: `${lesson.id}:read:${w.id}`, wordId: w.id, hanzi: w.hanzi,
      options: picks.map((p) => ({ id: p.id, label: p.thai })), answerId: w.id,
    };
  });
}

export function scoreReading(items: ReadingItem[], choices: Record<string, string>): SkillResult {
  return { correct: items.filter((it) => choices[it.id] === it.answerId).length, total: items.length };
}
