// Synthetic view models for the gallery: every screen in every state, with made-up data only (P3 dry-run).
import { listeningQuestions } from '../core/listening.ts';
import type { Lesson, Word } from '../core/ports.ts';
import { readingExercise } from '../core/reading.ts';
import type { ExamParts, LessonCard, ListenData, ReadData } from './types.ts';

const w = (id: string, hanzi: string, pinyin: string, thai: string, reviewed = false): Word => ({ id, hanzi, pinyin, thai, reviewed });
export const WORDS: Word[] = [w('w001', '一', 'yī', 'หนึ่ง'), w('w002', '二', 'èr', 'สอง'), w('w003', '三', 'sān', 'สาม'), w('w004', '四', 'sì', 'สี่', true), w('w005', '五', 'wǔ', 'ห้า')];
export const LESSON: Lesson = {
  id: 'G01', title: 'ตัวเลข (ตัวอย่าง)', words: WORDS,
  sentences: [{ id: 'gs1', hanzi: '一二三', pinyin: 'yī èr sān', thai: 'หนึ่ง สอง สาม', reviewed: false }],
  dialogues: [{ id: 'gd1', title: 'นับเลข', lines: [{ speaker: 'A', hanzi: '一二三', pinyin: 'yī èr sān', thai: 'หนึ่ง สอง สาม', reviewed: false }, { speaker: 'B', hanzi: '四五', pinyin: 'sì wǔ', thai: 'สี่ ห้า', reviewed: true }] }],
};
const skills = (p: number | undefined) => ({ listening: p === undefined ? undefined : { correct: p, total: 10, percent: p * 10 }, speaking: undefined, reading: undefined, writing: undefined });
export const CARDS: LessonCard[] = [
  { id: 'G01', title: 'ตัวเลข (ตัวอย่าง)', status: 'done', wordCount: 20, skills: skills(8) },
  { id: 'G02', title: 'ทักทาย (ตัวอย่าง)', status: 'open', wordCount: 20, skills: skills(undefined) },
  { id: 'G03', title: 'ครอบครัว (ตัวอย่าง)', status: 'locked', wordCount: 20, skills: skills(undefined) },
];
export const LISTEN: ListenData = { sets: (['word', 'meaning', 'tone'] as const).map((kind) => ({ kind, labelTh: kind, questions: listeningQuestions(LESSON, kind) })) };
export const READ: ReadData = { items: readingExercise(LESSON), words: Object.fromEntries(WORDS.map((x) => [x.id, x])) };
export const EXAM: ExamParts = { listen: LISTEN, speak: { words: WORDS.slice(0, 2), mic: 'ready' }, read: READ, write: { chars: ['一', '二'] } };
export const SUMMARY_SKILLS = { listening: { correct: 8, total: 10, percent: 80 }, speaking: { correct: 3, total: 5, percent: 60 }, reading: undefined, writing: undefined };
