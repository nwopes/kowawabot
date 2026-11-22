// Kowawa: a live-events source that survives a proxy which holds a stream back until it ends (a Cloudflare quick tunnel
// does this, so nothing arrives and chats never update). It starts as a normal EventSource; if the server's first frame
// has not arrived in time it switches to short requests (`poll=1`) that the server ends after each batch of frames.
import type { LiveEventSourceLike } from "./live-events";

export const STREAM_SILENT_MS = 5_000;
const POLL_FLAG = "kowawa-live-poll";

type NativeSource = { onopen: unknown; onerror: unknown; onmessage: unknown; close: () => void };
type NativeCtor = new (url: string) => NativeSource;

function remembered(): boolean {
  try { return sessionStorage.getItem(POLL_FLAG) === "1"; } catch { return false; }
}
function remember(): void {
  try { sessionStorage.setItem(POLL_FLAG, "1"); } catch { /* private mode: decided again next time */ }
}

/** One SSE block ("id: …\ndata: …") as the message an EventSource would deliver; comments and empty blocks give null. */
export function parseSseBlock(block: string): { data: string; lastEventId?: string } | null {
  let id: string | undefined;
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
    else if (line.startsWith("id:")) id = line.slice(3).trim();
  }
  return data.length ? { data: data.join("\n"), ...(id ? { lastEventId: id } : {}) } : null;
}

export function withPoll(url: string, since: string | null): string {
  const [path, query = ""] = url.split("?");
  const params = new URLSearchParams(query);
  params.set("poll", "1");
  if (since) params.set("since", since);
  return `${path}?${params}`;
}

export function resilientEventSource(url: string, Native: NativeCtor, silentMs = STREAM_SILENT_MS): LiveEventSourceLike {
  const adapter: LiveEventSourceLike = { onopen: null, onerror: null, onmessage: null, close: () => undefined };
  let closed = false;
  let native: NativeSource | null = null;
  let abort: AbortController | null = null;
  let silent: ReturnType<typeof setTimeout> | null = null;

  const poll = async () => {
    let since = new URLSearchParams(url.split("?")[1] ?? "").get("since");
    // A quiet poll is held for 20 s, so "open" cannot wait for the first answer: a failure is reported by onerror.
    let failures = 0;
    let opened = true;
    adapter.onopen?.();
    while (!closed) {
      abort = new AbortController();
      // The server holds a quiet request for 20 s; well past that the connection is dead.
      const dead = setTimeout(() => abort?.abort(), 45_000);
      let text: string;
      try {
        const response = await fetch(withPoll(url, since), { signal: abort.signal, credentials: "same-origin", cache: "no-store" });
        if (!response.ok) throw new Error(String(response.status));
        text = await response.text();
      } catch {
        clearTimeout(dead);
        if (closed) return;
        // A request cut off while the app was in the background, or one blip: ask again quietly before calling it lost.
        failures += 1;
        if (failures <= 3) { await new Promise((resolve) => setTimeout(resolve, 400 * failures)); continue; }
        adapter.onerror?.();
        return;
      }
      failures = 0;
      clearTimeout(dead);
      if (closed) return;
      if (!opened) { opened = true; adapter.onopen?.(); }
      for (const block of text.split("\n\n")) {
        const message = parseSseBlock(block);
        if (!message) continue;
        if (message.lastEventId) since = message.lastEventId;
        else {
          // hello carries the cursor in its body; without it a first poll would start from nothing every time.
          try {
            const frame = JSON.parse(message.data) as { kind?: unknown; cursor?: unknown };
            if (frame.kind === "hello" && typeof frame.cursor === "string" && frame.cursor && !since) since = frame.cursor;
            else if (frame.kind === "hello" && typeof frame.cursor === "string" && (frame as { resumed?: unknown }).resumed === false) since = frame.cursor;
          } catch { /* not ours to judge: the reader ignores it too */ }
        }
        adapter.onmessage?.(message);
        if (closed) return;
      }
    }
  };

  const startPolling = () => {
    if (silent) clearTimeout(silent);
    silent = null;
    native?.close();
    native = null;
    void poll();
  };

  adapter.close = () => {
    closed = true;
    if (silent) clearTimeout(silent);
    native?.close();
    abort?.abort();
  };

  if (remembered() || typeof fetch !== "function") {
    queueMicrotask(() => { if (!closed) startPolling(); });
    return adapter;
  }

  let heard = false;
  const source = new Native(url);
  native = source;
  source.onopen = () => adapter.onopen?.();
  source.onerror = () => { if (native === source) adapter.onerror?.(); };
  source.onmessage = (event: { data: string; lastEventId?: string }) => {
    heard = true;
    if (silent) { clearTimeout(silent); silent = null; }
    adapter.onmessage?.(event);
  };
  silent = setTimeout(() => {
    silent = null;
    if (closed || heard) return;
    remember();
    startPolling();
  }, silentMs);
  return adapter;
}
