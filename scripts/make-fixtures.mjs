// Regenerates the synthetic fixtures. None of this is real learner data.
import { mkdirSync, writeFileSync } from 'node:fs';

const w = (id, hanzi, pinyin, thai) => ({ id, hanzi, pinyin, thai, reviewed: false });
const lessons = [
  { id: 'fx-01', title: 'ทักทาย (ตัวอย่าง)', words: [
    w('w001', '你好', 'nǐ hǎo', 'สวัสดี'), w('w002', '谢谢', 'xièxie', 'ขอบคุณ'), w('w003', '再见', 'zàijiàn', 'ลาก่อน'),
    w('w004', '我', 'wǒ', 'ฉัน'), w('w005', '你', 'nǐ', 'คุณ')] },
  { id: 'fx-02', title: 'เครื่องดื่ม (ตัวอย่าง)', words: [
    w('w006', '喝', 'hē', 'ดื่ม'), w('w007', '水', 'shuǐ', 'น้ำ'), w('w008', '茶', 'chá', 'ชา'),
    w('w009', '吃', 'chī', 'กิน'), w('w010', '米饭', 'mǐfàn', 'ข้าวสวย')] },
];
const progress = { schemaVersion: 1, completedLessons: ['fx-01'], reviews: [{ wordId: 'w002', level: 1, dueOn: '2030-01-01' }] };

function wav(seconds, hz) {
  const rate = 16000, n = Math.round(rate * seconds), buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(8000 * Math.sin((2 * Math.PI * hz * i) / rate)), 44 + i * 2);
  return buf;
}

mkdirSync('fixtures', { recursive: true });
const note = 'synthetic fixture, not real data';
writeFileSync('fixtures/lessons.json', JSON.stringify({ note, lessons }, null, 2) + '\n');
writeFileSync('fixtures/progress.dry-run.json', JSON.stringify({ note, progress }, null, 2) + '\n');
writeFileSync('fixtures/silence.wav', wav(0.25, 0));
writeFileSync('fixtures/tone.wav', wav(0.25, 440));
