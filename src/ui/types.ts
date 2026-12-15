// View models. A screen only gets one of these, so every state can be shown with synthetic data (P3 dry-run).
import type { Lesson, Skill, Word } from '../core/ports.ts';
import type { ListeningKind, ListeningQuestion } from '../core/listening.ts';
import type { ReadingItem } from '../core/reading.ts';
import type { MicState } from '../core/speaking.ts';
import type { ExamGrade } from '../core/exam.ts';
import type { LessonStatus } from '../core/curriculum.ts';
import type { SkillSummary } from '../core/summary.ts';

/** One word answered in a practice: feeds the spaced review queue (DEC-062). */
export interface WordOutcome { wordId: string; correct: boolean }
export type Load<T> =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'error'; messageTh: string }
  | { kind: 'ready'; data: T };

export interface LessonCard { id: string; title: string; status: LessonStatus; wordCount: number; skills: Record<Skill, SkillSummary | undefined> }
export interface TodayData { next?: { id: string; title: string }; dueCount: number; completed: number; total: number }
export interface MapData { lessons: LessonCard[] }
export interface LessonData { lesson: Lesson; status: LessonStatus; contentVersion: string }
export interface ProgressData { completed: number; total: number; skills: Record<Skill, SkillSummary>; dueCount: number }
export interface SummaryData { lessonId: string; title: string; skills: Record<Skill, SkillSummary | undefined>; completed: boolean; nextLessonId?: string }
export interface ReviewCard { wordId: string; hanzi: string; pinyin: string; thai: string; reviewed: boolean }
export interface AboutData { appVersion: string; contentVersion: string }
export interface Licence { name: string; licence: string; use: string }

export const SKILL_TH: Record<Skill, string> = { listening: 'ฟัง', speaking: 'พูด', reading: 'อ่าน', writing: 'เขียน' };
export const STATUS_TH: Record<LessonStatus, string> = { locked: 'ยังล็อก', open: 'พร้อมเรียน', done: 'เรียนจบแล้ว' };

export interface PinyinData { examples: { tone: number; words: Word[] }[] }
export interface ListenData { sets: { kind: ListeningKind; labelTh: string; questions: ListeningQuestion[] }[] }
export interface ReadData { items: ReadingItem[]; words: Record<string, Word> }
export interface SpeakData { words: Word[]; mic: MicState }
export interface WriteData { chars: string[]; /** Only single-character words feed the review queue from writing. */ wordIdByChar?: Record<string, string> }
export interface ReviewData { cards: ReviewCard[] }
export interface ExamParts { listen: ListenData; speak: SpeakData; read: ReadData; write: WriteData }
export type { ExamGrade };
