import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { asyncHandler, httpError } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';
import { notify } from '../utils/notify.js';
import { signedUrl } from '../services/signing.js';

const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');
const state = (l) => (l.revoked_at ? 'revoked' : new Date(l.expires_at) <= new Date() ? 'expired' : l.max_views && l.view_count >= l.max_views ? 'used up' : 'active');

function logEvent(req, link, event) {
  supabase.from('share_events').insert({ link_id: link.id, owner_id: link.owner_id, event, ip: req.ip, user_agent: req.headers['user-agent']?.slice(0, 300) }).then(() => {});
}

// ---------- owner endpoints ----------
export const create = asyncHandler(async (req, res) => {
  const b = z.object({
    document_id: z.string().uuid(),
    expires_in_hours: z.number().int().min(1).max(24 * 30).default(24),
    password: z.string().min(4, 'Link passwords need at least 4 characters').max(100).nullish(),
    max_views: z.number().int().min(1).max(1000).nullish(),
  }).parse(req.body);
  const { data: doc } = await supabase.from('documents').select('id,title').eq('id', b.document_id).eq('owner_id', req.user.id).is('deleted_at', null).maybeSingle();
  if (!doc) throw httpError(404, 'Document not found.');
  const token = crypto.randomBytes(32).toString('base64url');
  const { data, error } = await supabase.from('share_links').insert({
    owner_id: req.user.id, document_id: doc.id, token_hash: hash(token),
    password_hash: b.password ? await bcrypt.hash(b.password, 10) : null,
    expires_at: new Date(Date.now() + b.expires_in_hours * 3600000).toISOString(), max_views: b.max_views || null,
  }).select().single();
  if (error) throw httpError(500, error.message);
  audit(req, { action: 'share_link_created', entity: 'document', entity_id: doc.id, metadata: { hours: b.expires_in_hours, password: Boolean(b.password) } });
  res.status(201).json({ id: data.id, url: `${env.clientUrl}/s/${token}`, expires_at: data.expires_at, note: 'Copy this link now. For security it cannot be shown again.' });
});

export const list = asyncHandler(async (req, res) => {
  const { data, error } = await supabase.from('share_links').select('id,expires_at,max_views,view_count,revoked_at,created_at,password_hash,document:documents(id,title,file_ext)').eq('owner_id', req.user.id).order('created_at', { ascending: false }).limit(100);
  if (error) throw httpError(500, error.message);
  res.json(data.map(({ password_hash, ...l }) => ({ ...l, has_password: Boolean(password_hash), status: state(l) })));
});

export const revoke = asyncHandler(async (req, res) => {
  const { data } = await supabase.from('share_links').update({ revoked_at: new Date().toISOString() }).eq('id', req.params.id).eq('owner_id', req.user.id).is('revoked_at', null).select('id,document_id').maybeSingle();
  if (!data) throw httpError(404, 'Active link not found.');
  audit(req, { action: 'share_link_revoked', entity: 'document', entity_id: data.document_id });
  res.json({ ok: true });
});

export const events = asyncHandler(async (req, res) => {
  const { data: l } = await supabase.from('share_links').select('id').eq('id', req.params.id).eq('owner_id', req.user.id).maybeSingle();
  if (!l) throw httpError(404, 'Link not found.');
  const { data } = await supabase.from('share_events').select('id,event,ip,user_agent,created_at').eq('link_id', l.id).order('created_at', { ascending: false }).limit(100);
  res.json(data || []);
});

// ---------- public endpoints (no account needed, token is the credential) ----------
async function findLink(token) {
  if (!token || token.length < 20 || token.length > 100) throw httpError(404, 'This link is not valid.');
  const { data } = await supabase.from('share_links').select('*, document:documents(id,title,file_name,file_ext,size_bytes,storage_path,mime_type,deleted_at)').eq('token_hash', hash(token)).maybeSingle();
  if (!data || !data.document || data.document.deleted_at) throw httpError(404, 'This link is not valid.');
  return data;
}
const assertUsable = (l) => { const s = state(l); if (s !== 'active') throw httpError(410, `This link is no longer available (${s}).`, 'LINK_' + s.toUpperCase().replace(' ', '_')); };

export const publicMeta = asyncHandler(async (req, res) => {
  const l = await findLink(req.params.token);
  assertUsable(l);
  res.json({ requires_password: Boolean(l.password_hash), file_name: l.document.file_name, ext: l.document.file_ext, size_bytes: l.document.size_bytes, expires_at: l.expires_at });
});

export const publicAccess = asyncHandler(async (req, res) => {
  const { password, download } = z.object({ password: z.string().max(100).nullish(), download: z.boolean().optional() }).parse(req.body || {});
  const l = await findLink(req.params.token);
  assertUsable(l);
  if (l.password_hash) {
    const ok = password && (await bcrypt.compare(password, l.password_hash));
    if (!ok) {
      logEvent(req, l, 'password_failed');
      audit(req, { action: 'share_password_failed', actor_id: null, owner_id: l.owner_id, entity: 'share_link', entity_id: l.id });
      throw httpError(401, 'Incorrect password.', 'BAD_PASSWORD');
    }
  }
  const out = await signedUrl(l.document.storage_path, { download: Boolean(download), fileName: l.document.file_name });
  await supabase.from('share_links').update({ view_count: l.view_count + 1 }).eq('id', l.id);
  logEvent(req, l, download ? 'downloaded' : 'viewed');
  if (l.view_count === 0) notify(l.owner_id, { type: 'download', title: 'Your shared link was opened', body: `Someone opened the link for "${l.document.title}".`, link: '/shared' });
  res.json({ ...out, file_name: l.document.file_name, mime_type: l.document.mime_type });
});

export const publicReport = asyncHandler(async (req, res) => {
  const { reason } = z.object({ reason: z.string().trim().min(3).max(500) }).parse(req.body);
  const l = await findLink(req.params.token);
  await supabase.from('abuse_reports').insert({ share_link_id: l.id, target_user_id: l.owner_id, reason });
  audit(req, { action: 'abuse_report_filed', actor_id: null, owner_id: l.owner_id, entity: 'share_link', entity_id: l.id });
  res.json({ ok: true });
});
