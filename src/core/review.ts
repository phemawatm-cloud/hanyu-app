// CORE-008: spaced review. Five boxes; due after 1, 2, 4, 8, 16 days; a wrong answer returns to box 1.
import { addDays } from './dates.ts';
import type { ReviewState } from './ports.ts';

export const INTERVAL_DAYS = [1, 2, 4, 8, 16] as const;
type Level = ReviewState['level'];

/** A new word starts in box 1. A right answer moves up one box (box 5 stays) and is due after that box's interval. */
export function answerReview(prev: ReviewState | undefined, wordId: string, correct: boolean, today: string): ReviewState {
  const level: Level = !correct ? 1 : (Math.min((prev?.level ?? 1) + 1, 5) as Level);
  return { wordId, level, dueOn: addDays(today, INTERVAL_DAYS[level - 1]) };
}

export function applyAnswer(reviews: ReviewState[], wordId: string, correct: boolean, today: string): ReviewState[] {
  const prev = reviews.find((r) => r.wordId === wordId);
  const next = answerReview(prev, wordId, correct, today);
  return [...reviews.filter((r) => r.wordId !== wordId), next];
}

/** Words due today or earlier: oldest due date first, then lower box (often-missed words) first. */
export function dueQueue(reviews: ReviewState[], today: string): ReviewState[] {
  return reviews.filter((r) => r.dueOn <= today)
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.level - b.level || a.wordId.localeCompare(b.wordId));
}
