// Fail-closed network guard. Every attempt is recorded in `attempts` and throws.
import dgram from 'node:dgram';
import dns from 'node:dns';
import net from 'node:net';
import { syncBuiltinESMExports } from 'node:module';

export class DryRunViolation extends Error {}
export const attempts: string[] = [];

function deny(what: string) {
  return (): never => {
    attempts.push(what);
    throw new DryRunViolation(`dry-run guard: blocked ${what}`);
  };
}

net.Socket.prototype.connect = deny('socket connect') as typeof net.Socket.prototype.connect;
net.Server.prototype.listen = deny('server listen') as typeof net.Server.prototype.listen;
dns.lookup = deny('dns lookup') as unknown as typeof dns.lookup;
dns.promises.lookup = deny('dns lookup') as unknown as typeof dns.promises.lookup;
dns.resolve = deny('dns resolve') as unknown as typeof dns.resolve;
dns.promises.resolve = deny('dns resolve') as unknown as typeof dns.promises.resolve;
dgram.Socket.prototype.send = deny('udp send') as typeof dgram.Socket.prototype.send;
dgram.Socket.prototype.connect = deny('udp connect') as typeof dgram.Socket.prototype.connect;
globalThis.fetch = deny('fetch') as typeof fetch;
globalThis.WebSocket = class { constructor() { deny('websocket')(); } } as unknown as typeof WebSocket;
syncBuiltinESMExports();
