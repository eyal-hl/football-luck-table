import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const CACHE = new URL('../.cache/', import.meta.url);
const lastCall = new Map<string, number>();

interface Options {
  headers?: Record<string, string>;
  /** Least time between two requests to the same host, in ms. */
  gap?: number;
  /** Reuse an earlier download. Only for pages that no longer change. */
  cache?: boolean;
  encoding?: string;
}

/** Download a page, one request at a time per host, waiting and retrying when told to slow down. */
export async function download(url: string, { headers, gap = 1000, cache, encoding = 'utf-8' }: Options = {}): Promise<string> {
  const file = new URL(createHash('sha1').update(url).digest('hex'), CACHE);
  if (cache && existsSync(file)) return readFileSync(file, 'utf8');

  const host = new URL(url).host;
  for (let attempt = 1; ; attempt++) {
    const wait = (lastCall.get(host) ?? 0) + gap - Date.now();
    if (wait > 0) await sleep(wait);
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) }).catch((e: Error) => e);
    lastCall.set(host, Date.now());
    if (response instanceof Error) {
      if (attempt === 5) throw new Error(`${host} can't be reached (${response.message})`);
      await sleep(15_000 * attempt);
      continue;
    }
    if (response.ok) {
      const text = new TextDecoder(encoding).decode(await response.arrayBuffer());
      if (cache) {
        mkdirSync(CACHE, { recursive: true });
        writeFileSync(file, text);
      }
      return text;
    }
    if ((response.status === 429 || response.status >= 500) && attempt < 5) {
      await sleep(Math.max(15_000 * attempt, 1000 * Number(response.headers.get('retry-after') ?? 0)));
      continue;
    }
    throw new Error(`${host} answered ${response.status}`);
  }
}
