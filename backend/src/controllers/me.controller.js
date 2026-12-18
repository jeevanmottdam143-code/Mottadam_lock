import { z } from 'zod';
import crypto from 'node:crypto';
import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError, cleanBody } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';
import { notify } from '../utils/notify.js';
import { ALLOWED_EXT, signatureMatches } from '../utils/files.js';

async function avatarUrl(path) {
  if (!path) return null;
  const { data } = await supabase.storage.from('avatars').createSignedUrl(path, 3600);
  return data?.signedUrl || null;
}

export const getMe = asyncHandler(async (req, res) => {
  const { data: settings } = await supabase.from('user_settings').select('*').eq('owner_id', req.user.id).maybeSingle();
  const p = req.user.profile;
  res.json({
    id: p.id, email: req.user.email, full_name: p.full_name, mobile: p.mobile, role: p.role, status: p.status,
    created_at: p.created_at, last_sign_in_at: req.user.lastSignInAt, email_verified: req.user.emailVerified,
    storage_quota_bytes: Number(p.storage_quota_bytes), avatar_url: await avatarUrl(p.avatar_path), settings,
  });
});

const profileSchema = z.object({
  full_name: z.string().trim().min(1, 'Name is required').max(120).optional(),
  mobile: z.string().trim().regex(/^[+0-9 ()-]{7,20}$/, 'Enter a valid mobile number').nullish(),
});
export const updateMe = asyncHandler(async (req, res) => {
  const body = profileSchema.parse(cleanBody(req.body));
  const { error } = await supabase.from('profiles').update(body).eq('id', req.user.id);
  if (error) throw httpError(500, error.message);
  audit(req, { action: 'profile_updated', entity: 'profile', entity_id: req.user.id });
  res.json({ ok: true });
});

const settingsSchema = z.object({
  language: z.enum(['en', 'te']).optional(),
  notify_expiry: z.boolean().optional(),
  notify_sharing: z.boolean().optional(),
  notify_activity: z.boolean().optional(),
  notify_email: z.boolean().optional(),
});
export const updateSettings = asyncHandler(async (req, res) => {
  const body = settingsSchema.parse(req.body);
  const { data, error } = await supabase.from('user_settings').update(body).eq('owner_id', req.user.id).select().single();
  if (error) throw httpError(500, error.message);
  res.json(data);
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  const f = req.file;
  if (!f) throw httpError(400, 'No image received.');
  const ext = f.originalname.split('.').pop().toLowerCase();
  if (!['jpg', 'jpeg', 'png'].includes(ext) || !signatureMatches(ext, f.buffer)) throw httpError(415, 'Profile pictures must be JPG or PNG images.');
  if (f.size > 2 * 1024 * 1024) throw httpError(413, 'Profile pictures can be up to 2 MB.');
  const path = `${req.user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('avatars').upload(path, f.buffer, { contentType: ALLOWED_EXT[ext] });
  if (error) throw httpError(502, `Upload failed: ${error.message}`);
  const old = req.user.profile.avatar_path;
  await supabase.from('profiles').update({ avatar_path: path }).eq('id', req.user.id);
  if (old) await supabase.storage.from('avatars').remove([old]);
  audit(req, { action: 'avatar_changed', entity: 'profile', entity_id: req.user.id });
  res.json({ avatar_url: await avatarUrl(path) });
});

/** Client reports security-relevant auth events it performed with Supabase Auth (login, password change, sign-out). */
export const authEvent = asyncHandler(async (req, res) => {
  const { event } = z.object({ event: z.enum(['login_success', 'password_changed', 'signout_others', 'signout_all']) }).parse(req.body);
  audit(req, { action: event, entity: 'auth', entity_id: req.user.id });
  if (event === 'password_changed') await notify(req.user.id, { type: 'security', title: 'Your password was changed', body: 'If this was not you, reset your password immediately and sign out all devices.', link: '/profile' });
  res.json({ ok: true });
});

/** Public + rate limited: records a failed sign-in so administrators can spot brute-force attempts. */
export const failedLogin = asyncHandler(async (req, res) => {
  const { email } = z.object({ email: z.string().email().max(200) }).parse(req.body);
  audit(req, { action: 'login_failed', actor_id: null, owner_id: null, entity: 'auth', metadata: { email: email.toLowerCase() } });
  res.json({ ok: true });
});
