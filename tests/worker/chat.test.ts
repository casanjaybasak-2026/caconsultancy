import { describe, it, expect, afterEach, vi } from 'vitest';
import worker from '../../worker/index';
import { sanitize } from '../../worker/chat';
import { freshEnv, mockFetch } from './helpers';

afterEach(() => vi.unstubAllGlobals());

const chat = (e: any, body: unknown, ip = '1.2.3.4') =>
  worker.fetch(
    new Request('https://site.test/api/chat', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: { 'cf-connecting-ip': ip },
    }),
    e,
  );

const anthropicOk = (text = 'Hello from Lina') => ({ content: [{ type: 'text', text }] });

describe('sanitize', () => {
  it('keeps valid turns, trims and requires a final user turn', () => {
    expect(sanitize({ messages: [{ role: 'user', content: '  hi  ' }] })).toEqual([{ role: 'user', content: 'hi' }]);
    expect(sanitize({ messages: [{ role: 'assistant', content: 'x' }, { role: 'user', content: 'q' }] })).toEqual([{ role: 'user', content: 'q' }]);
    expect(sanitize({ messages: [{ role: 'user', content: 'q' }, { role: 'assistant', content: 'a' }] })).toBeNull();
    expect(sanitize({ messages: [{ role: 'system', content: 'evil' }] })).toBeNull();
    expect(sanitize({})).toBeNull();
    expect(sanitize({ messages: [{ role: 'user', content: 'x'.repeat(5000) }] })![0].content.length).toBe(800);
  });
});

describe('POST /api/chat', () => {
  it('503 when no API key is configured', async () => {
    const res = await chat(freshEnv(), { messages: [{ role: 'user', content: 'hi' }] });
    expect(res.status).toBe(503);
  });

  it('400 on bad input', async () => {
    const e = { ...freshEnv(), ANTHROPIC_API_KEY: 'sk-test' };
    expect((await chat(e, 'not json')).status).toBe(400);
    expect((await chat(e, { messages: [] })).status).toBe(400);
  });

  it('calls Anthropic with Lina prompt and returns the reply', async () => {
    const calls = mockFetch({ 'POST api.anthropic.com': () => anthropicOk('Hi, I am Lina') });
    const e = { ...freshEnv(), ANTHROPIC_API_KEY: 'sk-test' };
    const res = await chat(e, { messages: [{ role: 'user', content: 'What do you do?' }] });
    expect(res.status).toBe(200);
    expect(((await res.json()) as any).reply).toBe('Hi, I am Lina');
    expect(calls).toHaveLength(1);
    expect(calls[0].headers['x-api-key']).toBe('sk-test');
    expect(calls[0].body.system).toContain('You are Lina');
    expect(calls[0].body.messages).toEqual([{ role: 'user', content: 'What do you do?' }]);
  });

  it('rate-limits a visitor after 30 messages a day without calling the model', async () => {
    const calls = mockFetch({ 'POST api.anthropic.com': () => anthropicOk() });
    const e = { ...freshEnv(), ANTHROPIC_API_KEY: 'sk-test' };
    for (let i = 0; i < 30; i++) await chat(e, { messages: [{ role: 'user', content: 'q' + i }] });
    const res = await chat(e, { messages: [{ role: 'user', content: 'one more' }] });
    const data = (await res.json()) as any;
    expect(data.limited).toBe(true);
    expect(calls).toHaveLength(30);
    // A different visitor is still served.
    const other = (await (await chat(e, { messages: [{ role: 'user', content: 'hi' }] }, '9.9.9.9')).json()) as any;
    expect(other.limited).toBeUndefined();
  });

  it('502 when the model call fails', async () => {
    mockFetch({ 'POST api.anthropic.com': () => new Response('boom', { status: 500 }) });
    const e = { ...freshEnv(), ANTHROPIC_API_KEY: 'sk-test' };
    expect((await chat(e, { messages: [{ role: 'user', content: 'hi' }] })).status).toBe(502);
  });
});
