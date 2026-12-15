// Contracts between layers (requirements 3.2). core declares them; data implements them.
export type Mode = 'dry-run' | 'real';

export interface Word { id: string; hanzi: string; pinyin: string; thai: string; reviewed: boolean; hskId?: string }
export interface Sentence { id: string; hanzi: string; pinyin: string; thai: string; reviewed: boolean }
export interface DialogueLine extends Omit<Sentence, 'id'> { speaker: 'A' | 'B' }
export interface Dialogue { id: string; title: string; lines: DialogueLine[] }
// sentences and dialogues are optional so the P0 fixtures (words only) stay valid.
export interface Lesson { id: string; title: string; words: Word[]; sentences?: Sentence[]; dialogues?: Dialogue[] }
export interface ReviewState { wordId: string; level: 1 | 2 | 3 | 4 | 5; dueOn: string }
export type Skill = 'listening' | 'speaking' | 'reading' | 'writing';
export interface SkillResult { correct: number; total: number }
// skillResults is optional so progress files written before P1 still load (latest attempt per lesson and skill).
export interface Progress {
  schemaVersion: 1;
  completedLessons: string[];
  reviews: ReviewState[];
  skillResults?: Record<string, Partial<Record<Skill, SkillResult>>>;
}

export interface ContentRepository { lesson(id: string): Promise<Lesson | undefined> }
export interface ProgressRepository {
  load(mode: Mode): Promise<Progress>;
  save(mode: Mode, progress: Progress): Promise<void>;
}
export interface SpeechRecognizer { recognize(audio: Uint8Array): Promise<string> }
export interface Clock { today(): string }

// mode is the last mode chosen on this device (DEC-063); absent means dry-run (CORE-010 default).
export interface Settings { schemaVersion: 1; dryRunPromptAnswered: boolean; mode?: Mode }
export interface SettingsRepository { load(): Promise<Settings>; save(settings: Settings): Promise<void> }

export interface BackupSummary { formatVersion: 1; exportedWith: string; completedLessons: number; reviewItems: number; lessonsWithResults: number }
export interface BackupGateway {
  /** Backup file text for the real-mode progress and settings (never audio, never dry-run data). */
  export(): Promise<string>;
  /** Checks the file and describes it without changing anything. Throws BackupFormatError. */
  inspect(text: string): BackupSummary;
  /** Saves the current real data aside, then replaces it. A bad file changes nothing. */
  import(text: string): Promise<BackupSummary>;
  /** Puts back what import replaced. False when there is nothing to undo. */
  rollback(): Promise<boolean>;
}
