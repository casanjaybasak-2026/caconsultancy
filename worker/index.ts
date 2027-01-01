import type { Env } from './env';
import { json } from './http';
import { isLegacyRoute, retiredRedirect } from './routes';
import { handleVerify, handleWebhook, handleEnquiry } from './booking';
import { handleManage } from './manage';
import { handleChat } from './chat';

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);

    if (url.pathname.startsWith('/api/')) {
      if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
      try {
        switch (url.pathname) {
          // New bookings are closed. Verify and webhook stay so earlier payments and refunds still settle.
          case '/api/booking/order': return json({ error: 'Bookings are closed. This website offers education only.' }, 410);
          case '/api/booking/verify': return await handleVerify(req, env);
          case '/api/booking/webhook': return await handleWebhook(req, env);
          case '/api/enquiry': return await handleEnquiry(req, env);
          case '/api/chat': return await handleChat(req, env);
        }
      } catch (err) {
        console.error('api error', url.pathname, err);
        return json({ error: 'Something went wrong. Please try again.' }, 500);
      }
      return json({ error: 'Not found' }, 404);
    }

    if (url.pathname === '/manage' || url.pathname.startsWith('/manage/')) {
      if (req.method !== 'GET') return new Response('Method not allowed', { status: 405 });
      return handleManage(req, env);
    }

    const moved = retiredRedirect(url.pathname);
    if (moved) return Response.redirect(new URL(moved, url).toString(), 301);

    if (isLegacyRoute(url.pathname)) {
      const res = await env.ASSETS.fetch(new Request(new URL('/app', url), req));
      const headers = new Headers(res.headers);
      headers.set('X-Robots-Tag', 'noindex');
      return new Response(res.body, { status: 200, headers });
    }

    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
