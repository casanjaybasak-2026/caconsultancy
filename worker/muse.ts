/**
 * Muse connector — an MCP server (streamable HTTP, JSON responses) at /mcp
 * so Meta's Muse agent can talk to Basak & Co.
 *
 * Tools:
 *   get_services_and_fees     read-only
 *   get_document_checklist    read-only
 *   request_consultation      saves a request (owner approves), returns the pay-and-book link
 *   request_whatsapp_followup saves a lead and alerts the owner with a wa.me link
 *
 * Nothing here books a time slot or takes money: the client still pays on
 * /appointment and CA Sanjay confirms the time, as on the website.
 *
 * Optional: set MUSE_CONNECTOR_TOKEN (wrangler secret) to require
 * "Authorization: Bearer <token>" on every request.
 */
import type { Env } from './env';
import { validateBookingInput, COMM_METHODS } from './booking';
import { insertEnquiry } from './db';
import { sendEnquiryEmail } from './email';
import { notifyOwner, waLink } from './notify';
import { feePaise } from './razorpay';

const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const SERVER_INFO = { name: 'basak-co-tax-desk', title: 'Basak & Co. Tax Desk', version: '1.0.0' };

export const SERVICES = [
  'Income Tax Return (ITR) filing',
  'GST registration and returns',
  'Tax audit support',
  'Accounting and bookkeeping',
  'Loan / CMA and project reports',
  'MIS and virtual CFO',
  'Business valuation and financial advisory',
];

/** Only checklists CA Sanjay has approved. Add more here after he reviews them. */
export const CHECKLISTS: Record<string, { title: string; items: string[] }> = {
  itr_salaried: {
    title: 'Documents for a salaried ITR',
    items: [
      'PAN', 'Aadhaar', 'Form 16', 'AIS / Form 26AS', 'Bank interest certificates',
      'Investment proofs (80C / 80D)', 'Home loan interest certificate (if any)',
      'Rent receipts (if claiming HRA)', 'Capital gains statement (if any)',
    ],
  },
};

const rupees = (paise: number) => 'Rs ' + (paise / 100).toLocaleString('en-IN');
const NOTICE = 'Never share passwords, OTPs, or bank/card numbers. General information only; CA Sanjay confirms everything personally.';

const TOOLS = [
  {
    name: 'get_services_and_fees',
    title: 'Services and fees',
    description: 'List the services of Basak & Co. (CA Sanjay Kumar Basak, Chartered Accountant, Kolkata; serves clients across India, mostly online), office hours, and the published consultation fee. Use when someone asks what the firm does or what a consultation costs.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_document_checklist',
    title: 'Document checklist',
    description: 'Get the list of documents a client should keep ready for a service. Currently available: itr_salaried (income tax return for a salaried person). For anything else it says CA Sanjay will confirm.',
    inputSchema: {
      type: 'object',
      properties: { service: { type: 'string', description: 'Checklist id, e.g. "itr_salaried", or the service in words.' } },
      required: ['service'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'request_consultation',
    title: 'Request a consultation',
    description: 'Send a consultation request to CA Sanjay for the user, then give the user the link to pay the consultation fee and confirm the booking. The time is confirmed by CA Sanjay on WhatsApp. Only call after the user has agreed and given their own name, email and 10-digit Indian mobile number.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string', description: '10-digit Indian mobile number' },
        service: { type: 'string', description: 'What they need help with' },
        preferred_date: { type: 'string', description: 'YYYY-MM-DD, today or later (optional)' },
        preferred_time: { type: 'string', description: 'e.g. "evening" or "11:00" (optional)' },
        communication_method: { type: 'string', enum: [...COMM_METHODS] },
        description: { type: 'string', description: 'Short note about the matter (optional). No PAN, Aadhaar or bank numbers.' },
      },
      required: ['name', 'email', 'phone', 'service'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  },
  {
    name: 'request_whatsapp_followup',
    title: 'Ask CA Sanjay to WhatsApp me',
    description: 'Ask Basak & Co. to contact the user on WhatsApp about a question. Only call after the user has agreed and given their own name and mobile number.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        phone: { type: 'string', description: '10-digit Indian mobile number' },
        email: { type: 'string', description: 'optional' },
        topic: { type: 'string', description: 'What they want to discuss' },
      },
      required: ['name', 'phone', 'topic'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  },
];

type ToolResult = { content: { type: 'text'; text: string }[]; isError?: boolean; structuredContent?: unknown };
const text = (t: string, structured?: unknown, isError = false): ToolResult => ({
  content: [{ type: 'text', text: t }], ...(structured ? { structuredContent: structured } : {}), ...(isError ? { isError } : {}),
});
const s = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

async function callTool(env: Env, name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const bookUrl = `${env.SITE_URL}/appointment`;
  switch (name) {
    case 'get_services_and_fees': {
      const fee = rupees(feePaise(env));
      return text(
        `Basak & Co. (CA Sanjay Kumar Basak), Kolkata.\nServices: ${SERVICES.join('; ')}.\n` +
          `One-to-one consultation: ${fee} including GST, paid online at ${bookUrl}.\n` +
          `Fees for other work depend on the case and are confirmed by CA Sanjay after reviewing documents.\n` +
          `Hours: Monday to Saturday, 10:00 AM to 6:00 PM IST. ${NOTICE}`,
        { services: SERVICES, consultation_fee_inr: feePaise(env) / 100, booking_url: bookUrl },
      );
    }
    case 'get_document_checklist': {
      const q = s(args.service).toLowerCase();
      const key = CHECKLISTS[q] ? q : /itr|income tax|return/.test(q) && /salar/.test(q) ? 'itr_salaried' : '';
      if (!key)
        return text(`CA Sanjay will confirm the documents for "${s(args.service, 80)}" personally. Available checklists: ${Object.keys(CHECKLISTS).join(', ')}. To ask, book a consultation at ${bookUrl}.`);
      const c = CHECKLISTS[key];
      return text(`${c.title}:\n- ${c.items.join('\n- ')}\n${NOTICE}`, { checklist: key, items: c.items });
    }
    case 'request_consultation': {
      const v = validateBookingInput({ ...args, client_type: 'Individual' });
      if (!v.ok) return text('Please fix: ' + Object.values(v.errors).join(' '), { errors: v.errors }, true);
      const b = v.value;
      const e = await insertEnquiry(env, {
        name: b.name, email: b.email, phone: b.phone, service: b.service,
        message: `[Via Muse] Consultation request. Preferred: ${b.preferred_date ?? '-'} ${b.preferred_time ?? ''} (${b.communication_method}). ${b.description ?? ''}`.trim(),
      });
      await Promise.all([
        sendEnquiryEmail(env, e),
        notifyOwner(env, `🤖 Muse consultation request from ${b.name} · ${b.phone}\n${b.service ?? ''}\nPreferred: ${b.preferred_date ?? '-'} ${b.preferred_time ?? ''} (${b.communication_method})\nWhatsApp: ${waLink(b.phone)}\nAll enquiries: ${env.SITE_URL}/manage`),
      ]);
      return text(
        `Request sent to CA Sanjay. To confirm the booking, pay the consultation fee of ${rupees(feePaise(env))} (incl. GST) here: ${bookUrl}. ` +
          `The exact time is confirmed on WhatsApp from +91 89108 54259.`,
        { request_id: e.id, status: 'awaiting_payment_and_confirmation', booking_url: bookUrl },
      );
    }
    case 'request_whatsapp_followup': {
      const name = s(args.name, 100);
      const digits = s(args.phone, 20).replace(/[\s\-()]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
      const topic = s(args.topic, 1000);
      const email = s(args.email, 200);
      const errors: string[] = [];
      if (name.length < 2) errors.push('Please give your name.');
      if (!/^[6-9]\d{9}$/.test(digits)) errors.push('Please give a valid 10-digit mobile number.');
      if (topic.length < 3) errors.push('Please say what you want to discuss.');
      if (errors.length) return text('Please fix: ' + errors.join(' '), undefined, true);
      const phone = '+91' + digits;
      const e = await insertEnquiry(env, { name, email: email || '(not given)', phone, service: null, message: `[Via Muse] WhatsApp follow-up requested: ${topic}` });
      await notifyOwner(env, `🤖 Muse: ${name} wants a WhatsApp follow-up\n${topic.slice(0, 300)}\nReply: ${waLink(phone)}\nAll enquiries: ${env.SITE_URL}/manage`);
      return text(`Done. Basak & Co. will message you on WhatsApp from +91 89108 54259 during office hours (Mon-Sat, 10 AM-6 PM IST).`, { request_id: e.id });
    }
  }
  throw Object.assign(new Error('Unknown tool: ' + name), { rpc: -32602 });
}

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: any };
const rpcRes = (id: Rpc['id'], result: unknown) => ({ jsonrpc: '2.0', id, result });
const rpcErr = (id: Rpc['id'], code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

async function handleRpc(env: Env, m: Rpc): Promise<object | null> {
  if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return rpcErr(m?.id, -32600, 'Invalid request');
  const isNotification = m.id === undefined;
  if (isNotification) return null;
  switch (m.method) {
    case 'initialize': {
      const asked = m.params?.protocolVersion;
      return rpcRes(m.id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: 'Tools for Basak & Co., a Chartered Accountant practice in Kolkata, India. Ask the user before sending any request on their behalf. Never ask for passwords, OTPs, PAN, Aadhaar or bank numbers.',
      });
    }
    case 'ping': return rpcRes(m.id, {});
    case 'tools/list': return rpcRes(m.id, { tools: TOOLS });
    case 'tools/call': {
      const name = m.params?.name;
      if (!TOOLS.some((t) => t.name === name)) return rpcErr(m.id, -32602, 'Unknown tool: ' + name);
      try {
        return rpcRes(m.id, await callTool(env, name, (m.params?.arguments ?? {}) as Record<string, unknown>));
      } catch (err) {
        console.error('muse tool error', name, err);
        return rpcRes(m.id, text('Something went wrong. Please try again or WhatsApp +91 89108 54259.', undefined, true));
      }
    }
    default: return rpcErr(m.id, -32601, 'Method not found: ' + m.method);
  }
}

const jsonRes = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status, headers: { ...(body === null ? {} : { 'content-type': 'application/json' }), 'cache-control': 'no-store', ...extra },
  });

export async function handleMcp(req: Request, env: Env): Promise<Response> {
  const token = env.MUSE_CONNECTOR_TOKEN;
  if (token && req.headers.get('authorization') !== `Bearer ${token}`)
    return jsonRes(rpcErr(null, -32001, 'Unauthorized'), 401, { 'www-authenticate': 'Bearer' });
  if (req.method === 'GET' || req.method === 'DELETE') return jsonRes(null, 405, { allow: 'POST' });
  if (req.method !== 'POST') return jsonRes(null, 405, { allow: 'POST' });

  let body: unknown;
  try { body = await req.json(); } catch { return jsonRes(rpcErr(null, -32700, 'Parse error'), 400); }

  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map((m) => handleRpc(env, m)))).filter(Boolean);
    return out.length ? jsonRes(out) : jsonRes(null, 202);
  }
  const out = await handleRpc(env, body as Rpc);
  return out ? jsonRes(out) : jsonRes(null, 202);
}
