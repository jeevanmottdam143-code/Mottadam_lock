import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export const mailConfigured = Boolean(env.smtp);
const transport = env.smtp
  ? nodemailer.createTransport({ host: env.smtp.host, port: env.smtp.port, secure: env.smtp.port === 465, auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined })
  : null;

export async function sendMail({ to, subject, text }) {
  if (!transport) return false;
  try { await transport.sendMail({ from: env.smtp.from, to, subject, text }); return true; }
  catch (e) { console.error('[mail] failed:', e.message); return false; }
}
