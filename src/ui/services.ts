// Everything the screens may ask of the outside world. The ui never imports data (GOV-002); src/app wires these to the real layers.
import type { BackupGateway, Lesson, Progress, SettingsRepository, SpeechRecognizer } from '../core/ports.ts';
import type { ModeController } from '../core/mode.ts';
import type { MicState } from '../core/speaking.ts';
import type { Stroke } from '../core/writing.ts';

export interface Services {
  appVersion: string;
  contentVersion: string;
  mode: ModeController;
  settings: SettingsRepository;
  backup: BackupGateway;
  recognizer: SpeechRecognizer;
  today(): string;
  loadLessons(): Promise<Lesson[]>;
  loadProgress(): Promise<Progress>;
  saveProgress(progress: Progress): Promise<void>;
  /** Plays the recorded clip of a word (w001), sentence (s…) or dialogue line (d…-n). */
  playAudio(clipId: string): Promise<void>;
  micState(): Promise<MicState>;
  requestMic(): Promise<MicState>;
  record(maxMs: number): Promise<Uint8Array>;
  loadStrokes(char: string): Promise<{ strokes: string[]; medians: Stroke[] }>;
  /** Offers a text file to the person to save (backup export). */
  saveTextFile(name: string, text: string): void;
  copyText(text: string): Promise<boolean>;
  /** 'first-load' until the speech model has been prepared once on this device (dialog UI-DLG-5). */
  speechModel(): 'ready' | 'first-load';
  prepareSpeechModel(): Promise<void>;
  /** Calls back when a new app version has been downloaded and waits for the learner's OK (UI-DLG-6). */
  onUpdateAvailable(callback: () => void): void;
  applyUpdate(): Promise<void>;
}
