// Browser-only helpers (microphone, audio playback, file save, clipboard). Not imported by core or ui.
import type { MicState } from '../core/speaking.ts';
import { asset } from './paths.ts';

export async function micState(): Promise<MicState> {
  try {
    const devs = await navigator.mediaDevices.enumerateDevices();
    if (!devs.some((d) => d.kind === 'audioinput')) return 'no-mic';
    const p = await navigator.permissions.query({ name: 'microphone' as PermissionName });
    return p.state === 'granted' ? 'ready' : 'denied';
  } catch { return 'getUserMedia' in (navigator.mediaDevices ?? {}) ? 'denied' : 'no-mic'; }
}
export async function requestMic(): Promise<MicState> {
  try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); return 'ready'; }
  catch (e) { return (e as DOMException).name === 'NotFoundError' ? 'no-mic' : 'denied'; }
}

function wav16(samples: Float32Array, rate: number): Uint8Array {
  const out = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const str = (o: number, s: string) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); out.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true);
  out.setUint16(22, 1, true); out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
  str(36, 'data'); out.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return new Uint8Array(out.buffer);
}
/** Records for a fixed time and returns WAV bytes. The audio stays in memory only (DATA-005). */
export async function record(maxMs: number): Promise<Uint8Array> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    const rec = new MediaRecorder(stream); const parts: Blob[] = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    const stopped = new Promise<void>((r) => (rec.onstop = () => r()));
    rec.start(); await new Promise((r) => setTimeout(r, maxMs)); rec.stop(); await stopped;
    const ctx = new AudioContext();
    try { const buf = await ctx.decodeAudioData(await new Blob(parts).arrayBuffer()); return wav16(buf.getChannelData(0), buf.sampleRate); }
    finally { void ctx.close(); }
  } finally { stream.getTracks().forEach((t) => t.stop()); }
}

let current: HTMLAudioElement | undefined;
export function playClip(clipId: string): Promise<void> {
  current?.pause();
  const a = (current = new Audio(asset(`content/audio/${clipId}.wav`)));
  return new Promise((resolve, reject) => { a.onended = () => resolve(); a.onerror = () => reject(new Error('audio')); a.play().catch(reject); });
}
export function saveTextFile(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
