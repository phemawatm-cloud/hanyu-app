// CORE-011 / KPI-01: final exam. Pass = overall >= 80% (all correct / all questions, DEC-049) and every skill >= 60% (DEC-039).
import { SKILLS } from './curriculum.ts';
import type { Skill, SkillResult } from './ports.ts';

export const OVERALL_PASS_PERCENT = 80;
export const SKILL_PASS_PERCENT = 60;

export interface ExamGrade {
  overallPercent: number;
  skillPercent: Record<Skill, number>;
  overallOk: boolean;
  weakSkills: Skill[];
  passed: boolean;
}

// Integer comparison (correct * 100 >= limit * total) avoids float error exactly at 79% / 80% and 59% / 60%.
const atLeast = (r: SkillResult, limit: number) => r.total > 0 && r.correct * 100 >= limit * r.total;
const percent = (r: SkillResult) => (r.total > 0 ? (r.correct * 100) / r.total : 0);

export function gradeExam(results: Record<Skill, SkillResult>): ExamGrade {
  for (const s of SKILLS) {
    const r = results[s];
    if (!r || !(r.total > 0) || r.correct < 0 || r.correct > r.total) throw new Error(`invalid exam result for ${s}`);
  }
  const all = SKILLS.reduce((a, s) => ({ correct: a.correct + results[s].correct, total: a.total + results[s].total }), { correct: 0, total: 0 });
  const overallOk = atLeast(all, OVERALL_PASS_PERCENT);
  const weakSkills = SKILLS.filter((s) => !atLeast(results[s], SKILL_PASS_PERCENT));
  return {
    overallPercent: percent(all),
    skillPercent: Object.fromEntries(SKILLS.map((s) => [s, percent(results[s])])) as Record<Skill, number>,
    overallOk, weakSkills, passed: overallOk && weakSkills.length === 0,
  };
}
