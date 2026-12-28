/// <reference types="node" />
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ask, type Source } from '../src/ask/server.js';

// The question box online (Vercel). It keeps the Gemini key on the server: set GEMINI_API_KEY in the Vercel project settings, never in the code.
// Only our own sites may call it, and each visitor gets a few questions a minute. If it refuses or fails, the site shows its ready answers.

const SITES = ['https://jyotiradityabordoloi-cyber.github.io'];
const PER_MINUTE = 8;
const seen = new Map<string, number[]>();
let source: Promise<Source> | undefined;

/** The files that ship with the function, or the same files from our own site when Vercel leaves them out. */
async function read(f: string, host: string) {
  try { return JSON.parse(await readFile(join(process.cwd(), 'public', 'data', f), 'utf8')); } catch { /* try the site */ }
  const r = await fetch(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || host}/data/${f}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`data ${f} ${r.status}`);
  return r.json();
}
const load = async (host: string): Promise<Source> => {
  const [meta, posts, detective] = await Promise.all(['meta.json', 'posts.json', 'detective.json'].map((f) => read(f, host)));
  return { meta, posts, detective };
};

function tooMany(who: string) {
  const now = Date.now();
  if (seen.size > 2000) seen.clear();
  const recent = (seen.get(who) ?? []).filter((t) => now - t < 60_000);
  seen.set(who, [...recent, now]);
  return recent.length >= PER_MINUTE;
}

export default {
  async fetch(request: Request): Promise<Response> {
    const origin = request.headers.get('origin') ?? '';
    const allowed = SITES.includes(origin) || origin === `https://${request.headers.get('host')}`;
    const headers: Record<string, string> = { 'Cache-Control': 'no-store', Vary: 'Origin' };
    if (allowed) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' });
    const send = (status: number, body: object) => Response.json(body, { status, headers });

    if (!allowed) return send(403, { error: 'not allowed' });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return send(405, { error: 'not allowed' });
    if (tooMany((request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim())) return send(429, { error: 'too many questions' });
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) return send(503, { error: 'not set up' });
    let data: Source;
    try {
      source ??= load(request.headers.get('host') ?? '');
      data = await source;
    } catch (e) {
      source = undefined; // try again next time
      console.warn('data:', e instanceof Error ? e.message : 'failed');
      return send(502, { error: 'no data' });
    }
    try {
      const body = await request.text();
      if (body.length > 4000) return send(413, { error: 'too long' });
      return send(200, await ask(JSON.parse(body).question, data, key, process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite'));
    } catch (e) {
      console.warn('ask:', e instanceof Error ? e.message : 'failed');
      return send(502, { error: 'no answer' });
    }
  },
};
