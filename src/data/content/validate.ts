// TEST-002 (script part): checks the lesson content file. `errors` must be empty before use; `warnings` are for the reviewer.
import { tonesOf } from '../../core/listening.ts';

export interface ContentReport { errors: string[]; warnings: string[]; words: number; sentences: number; dialogueLines: number }
type Json = Record<string, any>;

const PUNCT = /[\s，。！？、；：“”‘’（）,.!?;:'"()—…·]/gu;
const hanziOf = (s: string) => [...s.replace(PUNCT, '')].filter((c) => /\p{Script=Han}/u.test(c));

/** Hanzi characters vs pinyin syllables. 儿 may be erhua (nǎr) or a full syllable (érzi), so both counts are accepted. */
export function pinyinMatchesHanzi(hanzi: string, pinyin: string): boolean {
  const han = hanziOf(hanzi);
  const syl = tonesOf(pinyin.replace(/[^\p{L}\s']/gu, ' ')).length;
  const erhua = han.filter((c, i) => c === '儿' && i > 0).length;
  return syl === han.length || syl === han.length - erhua;
}

function checkText(where: string, o: Json, errors: string[]) {
  for (const k of ['hanzi', 'pinyin', 'thai']) if (typeof o[k] !== 'string' || o[k].trim() === '') errors.push(`${where}: ${k} is empty`);
  if (typeof o.reviewed !== 'boolean') errors.push(`${where}: reviewed must be true or false`);
  if (typeof o.hanzi === 'string' && typeof o.pinyin === 'string' && !pinyinMatchesHanzi(o.hanzi, o.pinyin)) {
    errors.push(`${where}: pinyin "${o.pinyin}" does not match "${o.hanzi}" in syllable count`);
  }
  if (typeof o.hanzi === 'string' && /[一-鿿]/.test(o.hanzi) === false) errors.push(`${where}: no Chinese characters`);
  if (typeof o.pinyin === 'string' && /[a-züv][1-5](?![\p{L}\d])/iu.test(o.pinyin)) errors.push(`${where}: pinyin must use tone marks, not tone numbers`);
}

export function validateContent(content: unknown, official?: { words: { simplified: string }[] }, opts: { lessons?: number; wordsPerLesson?: number } = {}): ContentReport {
  const errors: string[] = [], warnings: string[] = [];
  const report = (words = 0, sentences = 0, dialogueLines = 0): ContentReport => ({ errors, warnings, words, sentences, dialogueLines });
  const c = content as Json;
  if (!c || typeof c !== 'object') { errors.push('content is not an object'); return report(); }
  if (c.schemaVersion !== 1) errors.push('schemaVersion must be 1');
  if (typeof c.contentVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(c.contentVersion)) errors.push('contentVersion must look like 1.2.3');
  if (!Array.isArray(c.lessons)) { errors.push('lessons must be a list'); return report(); }
  const expectedLessons = opts.lessons ?? 15, perLesson = opts.wordsPerLesson ?? 20;
  if (c.lessons.length !== expectedLessons) errors.push(`expected ${expectedLessons} lessons, got ${c.lessons.length}`);

  const allowed = official ? new Set(official.words.flatMap((w) => w.simplified.split('|'))) : undefined;
  const ids = new Set<string>(), hanziSeen = new Map<string, string>();
  let words = 0, sentences = 0, dialogueLines = 0;
  const known = new Set<string>();
  for (const l of c.lessons as Json[]) {
    const lid = String(l?.id);
    if (typeof l?.id !== 'string' || typeof l?.title !== 'string' || !l.title.trim()) errors.push(`lesson ${lid}: id/title missing`);
    if (ids.has(lid)) errors.push(`duplicate lesson id ${lid}`); ids.add(lid);
    if (!Array.isArray(l?.words)) { errors.push(`lesson ${lid}: words missing`); continue; }
    if (l.words.length !== perLesson) errors.push(`lesson ${lid}: expected ${perLesson} words, got ${l.words.length}`);
    for (const w of l.words as Json[]) {
      words++;
      const where = `${lid}/${w?.id}`;
      if (typeof w?.id !== 'string' || ids.has(w.id)) errors.push(`${where}: missing or duplicate word id`); else ids.add(w.id);
      checkText(where, w, errors);
      if (typeof w?.hanzi === 'string') {
        if (hanziSeen.has(w.hanzi)) errors.push(`${where}: "${w.hanzi}" is already taught in ${hanziSeen.get(w.hanzi)}`);
        hanziSeen.set(w.hanzi, lid);
        if (allowed && !allowed.has(w.hanzi)) errors.push(`${where}: "${w.hanzi}" is not in the official level-1 list`);
        for (const ch of hanziOf(w.hanzi)) known.add(ch);
      }
    }
    // Characters outside the words taught so far are reported to the reviewer, not treated as errors (names and glue words).
    for (const s of (l.sentences ?? []) as Json[]) {
      sentences++;
      const where = `${lid}/${s?.id}`;
      if (typeof s?.id !== 'string' || ids.has(s.id)) errors.push(`${where}: missing or duplicate sentence id`); else ids.add(s.id);
      checkText(where, s, errors);
      const extra = [...new Set(hanziOf(String(s?.hanzi ?? '')).filter((ch) => !known.has(ch)))];
      if (extra.length) warnings.push(`${where}: characters not yet taught: ${extra.join('')}`);
    }
    for (const d of (l.dialogues ?? []) as Json[]) {
      if (typeof d?.id !== 'string' || ids.has(d.id)) errors.push(`${lid}/${d?.id}: missing or duplicate dialogue id`); else ids.add(d.id);
      if (!Array.isArray(d?.lines) || d.lines.length < 2) errors.push(`${lid}/${d?.id}: a dialogue needs at least 2 lines`);
      (d?.lines ?? []).forEach((ln: Json, i: number) => {
        dialogueLines++;
        const where = `${lid}/${d.id}#${i + 1}`;
        if (ln.speaker !== 'A' && ln.speaker !== 'B') errors.push(`${where}: speaker must be A or B`);
        checkText(where, ln, errors);
        const extra = [...new Set(hanziOf(String(ln?.hanzi ?? '')).filter((ch) => !known.has(ch)))];
        if (extra.length) warnings.push(`${where}: characters not yet taught: ${extra.join('')}`);
      });
    }
    if (!(l.sentences?.length > 0)) errors.push(`lesson ${lid}: no sentences`);
    if (!(l.dialogues?.length > 0)) errors.push(`lesson ${lid}: no dialogue`);
  }
  return report(words, sentences, dialogueLines);
}
