import 'dotenv/config';

const need = (k) => {
  if (!process.env[k]) {
    console.error(`\n[config] Missing required environment variable ${k}. Copy .env.example to .env and fill it in.\n`);
    process.exit(1);
  }
  return process.env[k];
};

const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 4000,
  supabaseUrl: need('SUPABASE_URL'),
  serviceKey: need('SUPABASE_SERVICE_ROLE_KEY'),
  origins,
  clientUrl: origins[0],
  bucket: process.env.STORAGE_BUCKET || 'documents',
  maxFileBytes: (Number(process.env.MAX_FILE_MB) || 25) * 1024 * 1024,
  projectQuotaBytes: Number(process.env.STORAGE_TOTAL_BYTES) || 1073741824,
  signedUrlTtl: Number(process.env.SIGNED_URL_TTL) || 60,
  smtp: process.env.SMTP_HOST
    ? { host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, user: process.env.SMTP_USER, pass: process.env.SMTP_PASS, from: process.env.MAIL_FROM || process.env.SMTP_USER }
    : null,
};
