export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  RAZORPAY_KEY_ID: string;
  RAZORPAY_KEY_SECRET: string;
  RAZORPAY_WEBHOOK_SECRET: string;
  RESEND_API_KEY: string;
  TELEGRAM_BOT_TOKEN: string;
  TELEGRAM_CHAT_ID: string;
  CALLMEBOT_API_KEY: string;
  OWNER_EMAIL: string;
  OWNER_WHATSAPP: string;
  BOOKING_FROM_EMAIL: string;
  CONSULTATION_FEE_PAISE: string;
  SITE_URL: string;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  ANTHROPIC_API_KEY?: string;
  MUSE_CONNECTOR_TOKEN?: string;
}
