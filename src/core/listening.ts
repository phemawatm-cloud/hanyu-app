// CORE-003: listening questions (hear a word, pick the word, the meaning, or the tones).
import type { Lesson, Word } from './ports.ts';

export type ListeningKind = 'word' | 'meaning' | 'tone';
export interface ListeningQuestion {
  id: string;
  kind: ListeningKind;
  /** The word whose recording is played (it can be replayed any number of times). */
  audioWordId: string;
  options: { id: string; label: string }[];
  answerId: string;
}

const TONE_MARKS: Record<string, number> = {};
for (const [tone, chars] of [[1, 'āēīōūǖ'], [2, 'áéíóúǘ'], [3, 'ǎěǐǒǔǚ'], [4, 'àèìòùǜ']] as const) {
  for (const c of chars) TONE_MARKS[c] = tone;
}
const V = 'aeiouüāēīōūǖáéíóúǘǎěǐǒǔǚàèìòùǜ';
const SYLLABLE = new RegExp(`(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?[${V}]+(?:ng|n|r)?(?![${V}])`, 'gi');

/** Tone number (1–4, 5 for neutral) of each syllable in a pinyin string. Syllables may be joined (xièxie) or spaced. */
export function tonesOf(pinyin: string): number[] {
  return (pinyin.normalize('NFC').match(SYLLABLE) ?? []).map((syl) => {
    for (const c of syl) if (TONE_MARKS[c]) return TONE_MARKS[c];
    return 5;
  });
}

const toneLabel = (tones: number[]) => tones.join('-');

// Deterministic: distractors come from the other words of the lesson in order after the target.
function others(words: Word[], target: Word, key: (w: Word) => string, count: number): Word[] {
  const start = words.indexOf(target);
  const out: Word[] = [];
  const used = new Set([key(target)]);
  for (let i = 1; i < words.length && out.length < count; i++) {
    const w = words[(start + i) % words.length];
    if (!used.has(key(w))) { used.add(key(w)); out.push(w); }
  }
  return out;
}

export function listeningQuestion(lesson: Lesson, wordId: string, kind: ListeningKind): ListeningQuestion {
  const word = lesson.words.find((w) => w.id === wordId);
  if (!word) throw new Error(`unknown word ${wordId}`);
  const id = `${lesson.id}:${kind}:${wordId}`;
  if (kind === 'tone') {
    const tones = tonesOf(word.pinyin);
    const labels = [toneLabel(tones)];
    for (let shift = 1; labels.length < 4 && shift <= 4; shift++) {
      labels.push(toneLabel(tones.map((t, i) => ((t - 1 + shift * (i + 1)) % 5) + 1)));
    }
    const unique = [...new Set(labels)];
    return { id, kind, audioWordId: word.id, options: unique.map((l) => ({ id: l, label: l })), answerId: toneLabel(tones) };
  }
  const key = kind === 'word' ? (w: Word) => w.hanzi : (w: Word) => w.thai;
  const list = [word, ...others(lesson.words, word, key, 3)];
  return { id, kind, audioWordId: word.id, options: list.map((w) => ({ id: w.id, label: key(w) })), answerId: word.id };
}

export function listeningQuestions(lesson: Lesson, kind: ListeningKind): ListeningQuestion[] {
  return lesson.words.map((w) => listeningQuestion(lesson, w.id, kind));
}

export const isCorrect = (q: ListeningQuestion, choiceId: string): boolean => q.answerId === choiceId;

export function scoreAnswers(questions: ListeningQuestion[], choices: Record<string, string>) {
  const correct = questions.filter((q) => isCorrect(q, choices[q.id])).length;
  return { correct, total: questions.length };
}
