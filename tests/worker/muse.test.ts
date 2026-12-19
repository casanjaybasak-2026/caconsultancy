import { describe, it, expect, afterEach, vi } from 'vitest';
import worker from '../../worker/index';
import { freshEnv, mockFetch } from './helpers';

afterEach(() => vi.unstubAllGlobals());

const mcp = (e: any, body: unknown, headers: Record<string, string> = {}) =>
  worker.fetch(new Request('https://site.test/mcp', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', ...headers } }), e);
const call = (e: any, name: string, args: unknown) => mcp(e, { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name, arguments: args } });

describe('/mcp Muse connector', () => {
  it('initializes and lists four tools', async () => {
    const e = freshEnv();
    const init = (await (await mcp(e, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } } })).json()) as any;
    expect(init.result.protocolVersion).toBe('2025-06-18');
    expect(init.result.capabilities.tools).toBeTruthy();
    const note = await mcp(e, { jsonrpc: '2.0', method: 'notifications/initialized' });
    expect(note.status).toBe(202);
    const list = (await (await mcp(e, { jsonrpc: '2.0', id: 2, method: 'tools/list' })).json()) as any;
    expect(list.result.tools.map((t: any) => t.name)).toEqual(['get_services_and_fees', 'get_document_checklist', 'request_consultation', 'request_whatsapp_followup']);
  });

  it('quotes only the configured consultation fee', async () => {
    const r = (await (await call(freshEnv(), 'get_services_and_fees', {})).json()) as any;
    expect(r.result.content[0].text).toContain('Rs 1,000 including GST');
    expect(r.result.structuredContent.consultation_fee_inr).toBe(1000);
  });

  it('gives the salaried ITR checklist and defers others', async () => {
    const e = freshEnv();
    const itr = (await (await call(e, 'get_document_checklist', { service: 'ITR for salaried person' })).json()) as any;
    expect(itr.result.content[0].text).toContain('Form 16');
    const gst = (await (await call(e, 'get_document_checklist', { service: 'GST registration' })).json()) as any;
    expect(gst.result.content[0].text).toContain('CA Sanjay will confirm');
  });

  it('saves a consultation request, alerts owner, returns booking link', async () => {
    const e = freshEnv();
    const calls = mockFetch({ 'api.telegram.org': () => ({ ok: true }), 'api.resend.com': () => ({ id: 'em_1' }) });
    const r = (await (await call(e, 'request_consultation', { name: 'Rahul Das', email: 'rahul@example.com', phone: '98300 12345', service: 'ITR filing', communication_method: 'Video Call' })).json()) as any;
    expect(r.result.isError).toBeUndefined();
    expect(r.result.content[0].text).toContain('https://site.test/appointment');
    const row = e.DB.raw.prepare('SELECT * FROM enquiries').get();
    expect(row).toMatchObject({ name: 'Rahul Das', phone: '+919830012345' });
    expect(row.message).toContain('[Via Muse]');
    expect(calls.some((c) => c.url.includes('telegram') && c.body.text.includes('Muse consultation'))).toBe(true);
  });

  it('rejects bad phone without saving', async () => {
    const e = freshEnv();
    const r = (await (await call(e, 'request_whatsapp_followup', { name: 'A B', phone: '123', topic: 'GST' })).json()) as any;
    expect(r.result.isError).toBe(true);
    expect(e.DB.raw.prepare('SELECT count(*) n FROM enquiries').get().n).toBe(0);
  });

  it('saves a WhatsApp follow-up lead', async () => {
    const e = freshEnv();
    mockFetch({ 'api.telegram.org': () => ({ ok: true }) });
    const r = (await (await call(e, 'request_whatsapp_followup', { name: 'Mitali Sen', phone: '+91 9876543210', topic: 'GST notice' })).json()) as any;
    expect(r.result.content[0].text).toContain('WhatsApp');
    expect(e.DB.raw.prepare('SELECT phone FROM enquiries').get().phone).toBe('+919876543210');
  });

  it('enforces the optional bearer token', async () => {
    const e = { ...freshEnv(), MUSE_CONNECTOR_TOKEN: 'sek' };
    expect((await mcp(e, { jsonrpc: '2.0', id: 1, method: 'ping' })).status).toBe(401);
    expect((await mcp(e, { jsonrpc: '2.0', id: 1, method: 'ping' }, { authorization: 'Bearer sek' })).status).toBe(200);
  });

  it('405 on GET, error on unknown method', async () => {
    const e = freshEnv();
    expect((await worker.fetch(new Request('https://site.test/mcp'), e)).status).toBe(405);
    const r = (await (await mcp(e, { jsonrpc: '2.0', id: 3, method: 'nope' })).json()) as any;
    expect(r.error.code).toBe(-32601);
  });
});
