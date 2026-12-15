// CORE-010: dry-run is the starting mode with its own progress; leaving it needs an explicit confirmation.
import type { Mode, Progress, ProgressRepository } from './ports.ts';

export interface ModeController {
  readonly mode: Mode;
  load(): Promise<Progress>;
  save(progress: Progress): Promise<void>;
  /** True once, when the first lesson starts while still in dry-run and the owner has not answered yet. */
  shouldAskToLeaveDryRun(): boolean;
  /** Records that the question was answered (either way) so it is not asked again. */
  answerPrompt(): void;
  /** Switches to real data only with confirm === true. Returns the resulting mode. */
  leaveDryRun(confirm: boolean): Mode;
  enterDryRun(): Mode;
}

export function createModeController(repo: ProgressRepository, opts: { promptAnswered?: boolean; initialMode?: Mode } = {}): ModeController {
  let mode: Mode = opts.initialMode ?? 'dry-run';
  let answered = opts.promptAnswered ?? false;
  let asked = false;
  return {
    get mode() { return mode; },
    load: () => repo.load(mode),
    save: (p) => repo.save(mode, p),
    shouldAskToLeaveDryRun() {
      if (mode !== 'dry-run' || answered || asked) return false;
      asked = true;
      return true;
    },
    answerPrompt() { answered = true; },
    leaveDryRun(confirm) {
      if (confirm === true) mode = 'real';
      return mode;
    },
    enterDryRun() { mode = 'dry-run'; return mode; },
  };
}
