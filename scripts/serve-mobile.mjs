// Run the built app over HTTPS on the local Wi-Fi so a phone can open it (microphone and service worker need HTTPS).
// Usage: npm run serve:mobile   (builds first; add --no-build to reuse dist/)
// The certificate is self-signed and kept in ~/.hanyu-app-dev/ (outside the project, so no key ever sits in the repo).
// Nothing leaves the local network; stop with Ctrl+C.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { homedir, networkInterfaces } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { staticHandler } from './static-server.mjs';

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
const port = Number(process.env.PORT ?? 8443);
const ips = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
if (ips.length === 0) { console.error('ไม่พบที่อยู่ในวง Wi-Fi/LAN: เชื่อมต่อเครือข่ายก่อน'); process.exit(1); }

if (!process.argv.includes('--no-build')) {
  const b = spawnSync('npx', ['vite', 'build'], { cwd: root, stdio: 'inherit' });
  if (b.status !== 0) process.exit(b.status ?? 1);
}
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) { console.error('ไม่พบ dist/ ให้รันโดยไม่ใส่ --no-build'); process.exit(1); }

// Certificate: valid for localhost and this machine's current addresses; recreated when the addresses change.
const dir = join(homedir(), '.hanyu-app-dev');
mkdirSync(dir, { recursive: true, mode: 0o700 });
const tag = createHash('sha256').update(ips.join(',')).digest('hex').slice(0, 10);
const key = join(dir, `key-${tag}.pem`), crt = join(dir, `cert-${tag}.pem`), cnf = join(dir, `openssl-${tag}.cnf`);
if (!existsSync(key) || !existsSync(crt)) {
  const san = ['DNS.1 = localhost', ...ips.map((ip, i) => `IP.${i + 1} = ${ip}`)].join('\n');
  writeFileSync(cnf, `[req]\ndistinguished_name = dn\nx509_extensions = v3\nprompt = no\n[dn]\nCN = hanyu-app-dev\n[v3]\nsubjectAltName = @alt\nbasicConstraints = CA:FALSE\nkeyUsage = digitalSignature, keyEncipherment\nextendedKeyUsage = serverAuth\n[alt]\n${san}\n`);
  const r = spawnSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '30', '-keyout', key, '-out', crt, '-config', cnf], { stdio: 'inherit' });
  if (r.status !== 0) { console.error('สร้างใบรับรองไม่สำเร็จ'); process.exit(1); }
}
const server = createServer({ key: readFileSync(key), cert: readFileSync(crt) }, staticHandler(dist));
server.listen(port, '0.0.0.0', () => {
  console.log('\nพู่กันจีน พร้อมให้มือถือในวง Wi-Fi เดียวกันเปิด (ข้อมูลไม่ออกนอกวง Wi-Fi):');
  for (const ip of ips) console.log(`  https://${ip}:${port}/`);
  console.log(`ใบรับรองสร้างเอง (หมดอายุ 30 วัน) อยู่ที่ ${crt}\nกด Ctrl+C เพื่อหยุด`);
});
