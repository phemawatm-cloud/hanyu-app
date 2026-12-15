// DATA-001: lessons come from the versioned content file. A bad file is refused as a whole.
import { ContentError } from '../../core/errors.ts';
import type { ContentRepository, Lesson } from '../../core/ports.ts';
import { validateContent } from './validate.ts';

export function contentRepository(content: unknown, official?: { words: { simplified: string }[] }): ContentRepository & { contentVersion: string } {
  const report = validateContent(content, official);
  if (report.errors.length) throw new ContentError('corrupt', report.errors[0]);
  const file = content as { contentVersion: string; lessons: Lesson[] };
  return {
    contentVersion: file.contentVersion,
    lesson: async (id) => structuredClone(file.lessons.find((l) => l.id === id)),
  };
}
