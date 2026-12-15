import { readFileSync } from 'node:fs';
import type { Lesson, Progress } from '../../src/core/ports.ts';

export const lessons: Lesson[] = JSON.parse(readFileSync('fixtures/lessons.json', 'utf8')).lessons;
export const emptyProgress = (): Progress => ({ schemaVersion: 1, completedLessons: [], reviews: [] });
