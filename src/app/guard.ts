// Browser-side guard (SEC-002, TEST-001 for the browser): the app never talks to another origin.
// Any request to a different origin is refused and recorded in window.__hanyuGuard.attempts so tests can read it.
export interface GuardState { attempts: string[] }

export function installNetworkGuard(win: Window & typeof globalThis = window): GuardState {
  const state: GuardState = { attempts: [] };
  (win as unknown as { __hanyuGuard: GuardState }).__hanyuGuard = state;
  const external = (url: string | URL | Request): boolean => {
    try {
      const raw = typeof url === 'string' ? url : url instanceof URL ? url.href : url.url;
      const u = new URL(raw, win.location.href);
      if (u.protocol === 'data:' || u.protocol === 'blob:') return false;
      return u.origin !== win.location.origin;
    } catch { return true; }
  };
  const refuse = (what: string, url: unknown) => { state.attempts.push(`${what} ${String(url)}`); throw new Error(`blocked: ${what} to another origin`); };
  const realFetch = win.fetch.bind(win);
  win.fetch = ((input: RequestInfo | URL, init?: RequestInit) => (external(input) ? refuse('fetch', typeof input === 'object' && 'url' in input ? input.url : input) : realFetch(input, init))) as typeof fetch;
  const open = win.XMLHttpRequest.prototype.open;
  win.XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]) {
    if (external(url)) refuse('xhr', url);
    return (open as (...a: unknown[]) => void).call(this, method, url, ...rest);
  } as typeof open;
  const RealWS = win.WebSocket;
  win.WebSocket = class extends RealWS { constructor(url: string | URL, protocols?: string | string[]) { if (external(url) && !String(url).startsWith('ws://127.0.0.1')) refuse('websocket', url); super(url, protocols); } } as typeof WebSocket;
  win.navigator.sendBeacon = (url: string | URL) => { refuse('beacon', url); return false; };
  return state;
}
