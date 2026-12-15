// DATA-008: stroke data per character (hanzi-writer-data format, Arphic Public License; ARPHICPL.TXT ships with it).
import { ContentError } from '../../core/errors.ts';
import type { Stroke } from '../../core/writing.ts';

export interface CharacterStrokes { strokes: string[]; medians: Stroke[] }

export function strokeRepository(read: (file: string) => Promise<string | undefined>) {
  return {
    async strokes(char: string): Promise<CharacterStrokes> {
      const text = await read(`${char}.json`);
      if (text === undefined) throw new ContentError('not-found', char);
      let j: any;
      try { j = JSON.parse(text); } catch { throw new ContentError('corrupt', char); }
      if (!Array.isArray(j?.strokes) || !Array.isArray(j?.medians) || j.strokes.length === 0 || j.strokes.length !== j.medians.length) throw new ContentError('corrupt', char);
      return { strokes: j.strokes, medians: j.medians };
    },
  };
}
