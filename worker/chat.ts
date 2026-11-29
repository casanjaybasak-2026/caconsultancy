import type { Env } from './env';
import { json } from './http';
import { LINA_MODEL, LINA_SYSTEM_PROMPT } from './lina';

/** Website chat with Lina. POST /api/chat  { messages: [{ role, content }] } → { reply } */

const MAX_MESSAGES = 16; // conversation turns sent to the model
const MAX_CHARS = 800; // per visitor message
const PER_VISITOR_DAILY = 30; // visitor messages per IP per day
const GLOBAL_DAILY = 500; // all visitors per day (cost guard)

type ChatMessage = { role: 'user' | 'assistant'; content: string };

/** Idempotent; cheap enough to run per request, so no separate migration step is needed. */
async function ensureTable(env: Env) {
  await env.DB.prepare(
    'CREATE TABLE IF NOT EXISTS lina_usage (key TEXT PRIMARY KEY, day TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0)',
  ).run();
}

async function sha256(text: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Increments the counter for `key` today and returns the new count. */
async function bump(env: Env, key: string, day: string): Promise<number> {
  const row = await env.DB.prepare(
    `INSERT INTO lina_usage (key, day, count) VALUES (?1, ?2, 1)
     ON CONFLICT(key) DO UPDATE SET count = CASE WHEN day = ?2 THEN count + 1 ELSE 1 END, day = ?2
     RETURNING count`,
  )
    .bind(key, day)
    .first<{ count: number }>();
  return row?.count ?? 1;
}

export function sanitize(input: unknown): ChatMessage[] | null {
  if (!input || typeof input !== 'object' || !Array.isArray((input as any).messages)) return null;
  const raw = (input as any).messages as unknown[];
  const out: ChatMessage[] = [];
  for (const m of raw.slice(-MAX_MESSAGES)) {
    if (!m || typeof m !== 'object') return null;
    const role = (m as any).role;
    const content = (m as any).content;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') return null;
    const text = content.trim().slice(0, MAX_CHARS);
    if (text) out.push({ role, content: text });
  }
  // The model expects the conversation to start and end with the visitor.
  while (out.length && out[0].role !== 'user') out.shift();
  if (!out.length || out[out.length - 1].role !== 'user') return null;
  return out;
}

export async function handleChat(req: Request, env: Env): Promise<Response> {
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'Chat is not available right now.' }, 503);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }
  const messages = sanitize(body);
  if (!messages) return json({ error: 'Invalid request.' }, 400);

  await ensureTable(env);
  const day = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10); // IST date
  const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';
  const visitorKey = 'v:' + (await sha256(`${ip}|${day}`)).slice(0, 32);
  const [visitorCount, globalCount] = await Promise.all([bump(env, visitorKey, day), bump(env, 'global', day)]);
  if (visitorCount > PER_VISITOR_DAILY || globalCount > GLOBAL_DAILY) {
    return json({
      reply:
        "I've reached my chat limit for today. Please message CA Sanjay on WhatsApp at https://wa.me/918910854259 or book a consultation at https://ca-sk-basak-consultancy.in/appointment.",
      limited: true,
    });
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: LINA_MODEL, max_tokens: 400, system: LINA_SYSTEM_PROMPT, messages }),
  });

  if (!res.ok) {
    console.error('lina upstream error', res.status, (await res.text()).slice(0, 300));
    return json({ error: 'Lina is unavailable right now. Please message us on WhatsApp.' }, 502);
  }
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const reply = (data.content ?? [])
    .filter((c) => c.type === 'text' && c.text)
    .map((c) => c.text)
    .join('\n')
    .trim();
  return json({ reply: reply || 'Sorry, I could not answer that. Please message us on WhatsApp.' });
}
