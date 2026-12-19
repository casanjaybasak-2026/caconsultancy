# Muse connector (Meta Muse)

Your website now has an MCP endpoint that Meta's Muse agent can use:

**https://ca-sk-basak-consultancy.in/mcp**

Code: `worker/muse.ts` · Tests: `tests/worker/muse.test.ts`

## What Muse can do

| Tool | What happens |
|---|---|
| get_services_and_fees | Lists your services, office hours, and the Rs 1,000 consultation fee (read from `CONSULTATION_FEE_PAISE`). No other fee is ever quoted. |
| get_document_checklist | Gives the salaried ITR checklist (same as Lina's). For anything else it says "CA Sanjay will confirm". |
| request_consultation | Saves the request in your Enquiries (D1, visible at /manage, marked `[Via Muse]`), emails you, sends a Telegram alert, and gives the client the /appointment link to pay and book. |
| request_whatsapp_followup | Saves the lead in Enquiries and sends you a Telegram alert with a wa.me link to reply from +91 89108 54259. |

Muse never books a time slot or takes money. You still approve every booking, as on the website.

## Deploy (5 minutes)

1. Merge the branch `muse-connector` into `main` on GitHub (or open it as a PR and merge).
2. On your computer, in the project folder:
   ```
   git pull
   npm ci
   npm run deploy
   ```
   (If Cloudflare deploys automatically from GitHub, step 2 is not needed.)
3. Optional but recommended: lock the endpoint with a secret key:
   ```
   npx wrangler secret put MUSE_CONNECTOR_TOKEN
   ```
   Type any long random text. Only enter this key in Muse's form, if it asks for an API key or Bearer token.
4. Check it works: open https://ca-sk-basak-consultancy.in/mcp in a browser. You should see a blank "405" page (it only answers Muse's POST requests).

## Muse submission form answers

**Step 1 – Overview**
- Connector name: Basak & Co. Tax Desk
- Company or developer: Basak & Co. (CA Sanjay Kumar Basak)
- Product website: https://ca-sk-basak-consultancy.in
- Example prompts:
  - Book a consultation with a CA for my income tax return
  - What documents do I need to file ITR as a salaried employee?
  - How much does a CA consultation cost at Basak & Co.?
  - Ask a Chartered Accountant in Kolkata to WhatsApp me about a GST notice

**Step 2 – Technical details**
- Type: MCP server
- Server URL: https://ca-sk-basak-consultancy.in/mcp
- Transport: Streamable HTTP
- Authentication: None, or Bearer token (the `MUSE_CONNECTOR_TOKEN` you set)

**Step 3 – Confirm**: read Meta's connector terms yourself before accepting.

## Before going live
- Check ICAI's current rules on advertising and soliciting clients.
- Add more checklists (GST, loan project report) in `CHECKLISTS` in `worker/muse.ts` only after you have approved the lists.
