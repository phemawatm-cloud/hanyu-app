// In-memory stand-ins used by tests and dry-run. Nothing here touches disk or network.
import type { Clock, ContentRepository, Lesson, Mode, Progress, ProgressRepository, SpeechRecognizer } from '../../core/ports.ts';

const empty = (): Progress => ({ schemaVersion: 1, completedLessons: [], reviews: [] });

export function fakeContent(lessons: Lesson[]): ContentRepository {
  return { lesson: async (id) => structuredClone(lessons.find((l) => l.id === id)) };
}

export function fakeProgress(): ProgressRepository {
  const store = new Map<Mode, Progress>();
  return {
    load: async (mode) => structuredClone(store.get(mode) ?? empty()),
    save: async (mode, progress) => void store.set(mode, structuredClone(progress)),
  };
}

export function fakeRecognizer(transcript: string): SpeechRecognizer {
  return { recognize: async () => transcript };
}

export function fakeClock(date: string): Clock {
  return { today: () => date };
}
