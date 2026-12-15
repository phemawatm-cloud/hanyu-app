// CORE-009: per-lesson results and progress for each of the four skills.
import { SKILLS } from './curriculum.ts';
import type { Lesson, Progress, Skill, SkillResult } from './ports.ts';

export interface SkillSummary { correct: number; total: number; percent: number | undefined }

const pct = (r: SkillResult) => (r.total > 0 ? Math.round((r.correct * 100) / r.total) : undefined);

export function lessonSummary(progress: Progress, lessonId: string): Record<Skill, SkillSummary | undefined> {
  const out = {} as Record<Skill, SkillSummary | undefined>;
  for (const s of SKILLS) {
    const r = progress.skillResults?.[lessonId]?.[s];
    out[s] = r ? { ...r, percent: pct(r) } : undefined;
  }
  return out;
}

/** Totals over all lessons that have a result, per skill, plus how many lessons are completed. */
export function progressSummary(progress: Progress, lessons: Lesson[]) {
  const skills = {} as Record<Skill, SkillSummary>;
  for (const s of SKILLS) {
    let correct = 0, total = 0;
    for (const l of lessons) {
      const r = progress.skillResults?.[l.id]?.[s];
      if (r) { correct += r.correct; total += r.total; }
    }
    skills[s] = { correct, total, percent: total > 0 ? Math.round((correct * 100) / total) : undefined };
  }
  const done = lessons.filter((l) => progress.completedLessons.includes(l.id)).length;
  return { completedLessons: done, totalLessons: lessons.length, skills };
}
