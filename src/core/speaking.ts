// CORE-005 (judge a spoken word) and CORE-006 (no mic, permission denied, recognizer failure -> self rating).
import type { SpeechRecognizer } from './ports.ts';

export type MicState = 'ready' | 'no-mic' | 'denied';
export type FallbackReason = 'no-mic' | 'denied' | 'recognizer-failed' | 'timeout';

export const TONE_NOTICE_TH = 'แอปตรวจแค่ว่าพูดถูกคำหรือไม่ ไม่ได้ให้คะแนนวรรณยุกต์';
const FALLBACK_TH: Record<FallbackReason, string> = {
  'no-mic': 'ไม่พบไมโครโฟน ให้ฟังเสียงต้นแบบเทียบ แล้วให้คะแนนตัวเอง',
  denied: 'ยังไม่ได้อนุญาตใช้ไมโครโฟน ให้ฟังเสียงต้นแบบเทียบ แล้วให้คะแนนตัวเอง',
  'recognizer-failed': 'รู้จำเสียงไม่ได้ในตอนนี้ ให้ฟังเสียงต้นแบบเทียบ แล้วให้คะแนนตัวเอง',
  timeout: 'รู้จำเสียงใช้เวลานานเกินไป ให้ฟังเสียงต้นแบบเทียบ แล้วให้คะแนนตัวเอง',
};

export type SpeakingOutcome =
  | { kind: 'judged'; correct: boolean; heard: string; noteTh: string }
  | { kind: 'self-rating'; reason: FallbackReason; messageTh: string };

/** Drops spaces and punctuation (ASCII and Chinese) so only the characters are compared. */
export function normalizeSpoken(text: string): string {
  return text.normalize('NFC').replace(/[\s\p{P}\p{S}]/gu, '');
}

/** DEC-048: correct only when every character matches. */
export function judgeSpoken(expected: string, transcript: string): boolean {
  const e = normalizeSpoken(expected);
  return e.length > 0 && e === normalizeSpoken(transcript);
}

const fallback = (reason: FallbackReason): SpeakingOutcome => ({ kind: 'self-rating', reason, messageTh: FALLBACK_TH[reason] });

export async function attemptSpeaking(opts: {
  mic: MicState; recognizer: SpeechRecognizer; audio: Uint8Array; expected: string; timeoutMs?: number;
}): Promise<SpeakingOutcome> {
  if (opts.mic !== 'ready') return fallback(opts.mic);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<'timeout'>((resolve) => { timer = setTimeout(() => resolve('timeout'), opts.timeoutMs ?? 10_000); });
  try {
    const heard = await Promise.race([opts.recognizer.recognize(opts.audio), timeout]);
    if (heard === 'timeout') return fallback('timeout');
    return { kind: 'judged', correct: judgeSpoken(opts.expected, heard), heard, noteTh: TONE_NOTICE_TH };
  } catch {
    return fallback('recognizer-failed');
  } finally {
    clearTimeout(timer);
  }
}

/** After listening to the model recording, the learner says whether they matched it. */
export const selfRatingResult = (matched: boolean) => ({ kind: 'self-rated' as const, correct: matched });
