import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { asyncHandler, httpError, searchTerm } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';
import { notify } from '../utils/notify.js';
import { recentErrors } from '../middleware/errors.js';
import { mailConfigured } from '../utils/mailer.js';

// NOTE: administrators only ever see account metadata and aggregate numbers here.
// No query in this file selects document titles, descriptions, file names or file contents, and no admin route can sign a file URL.

export const overview = asyncHandler(async (req, res) => {
  const { data, error } = await supabase.rpc('admin_overview');
  if (error) throw httpError(500, error.message);
  const [recent, events, reports] = await Promise.all([
    supabase.from('profiles').select('id,email,full_name,created_at,status').order('created_at', { ascending: false }).limit(8),
    supabase.from('audit_logs').select('id,action,actor_id,ip,created_at,metadata').in('action', ['login_failed', 'password_changed', 'admin_access_denied', 'account_suspended', 'account_reactivated', 'share_password_failed', 'role_changed']).order('created_at', { ascending: false }).limit(8),
    supabase.from('abuse_reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
  ]);
  res.json({ ...data, project_quota_bytes: env.projectQuotaBytes, recent_registrations: recent.data, recent_events: events.data, open_reports: reports.count || 0 });
});

export const users = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1), size = 25;
  let q = supabase.from('profiles').select('id,email,full_name,role,status,created_at,last_seen_at,storage_quota_bytes', { count: 'exact' }).order('created_at', { ascending: false }).range((page - 1) * size, page * size - 1);
  if (req.query.status === 'active' || req.query.status === 'suspended') q = q.eq('status', req.query.status);
  const term = searchTerm(req.query.q);
  if (term) q = q.or(`email.ilike.%${term}%,full_name.ilike.%${term}%`);
  const { data, error, count } = await q;
  if (error) throw httpError(500, error.message);
  res.json({ users: data, total: count, page, page_size: size });
});

export const userDetail = asyncHandler(async (req, res) => {
  const { data: p } = await supabase.from('profiles').select('id,email,full_name,mobile,role,status,created_at,last_seen_at,storage_quota_bytes').eq('id', req.params.id).maybeSingle();
  if (!p) throw httpError(404, 'User not found.');
  const [{ data: usage }, { data: authUser }, logs] = await Promise.all([
    supabase.rpc('owner_overview', { p_owner: p.id }),
    supabase.auth.admin.getUserById(p.id),
    supabase.from('audit_logs').select('id,action,ip,created_at').or(`actor_id.eq.${p.id},owner_id.eq.${p.id}`).order('created_at', { ascending: false }).limit(15),
  ]);
  res.json({ ...p, email_verified: Boolean(authUser?.user?.email_confirmed_at), last_sign_in_at: authUser?.user?.last_sign_in_at, document_count: usage?.total_documents ?? 0, storage_used: Number(usage?.storage_used ?? 0), folder_count: usage?.folders ?? 0, recent_activity: logs.data });
});

async function setStatus(req, res, suspended) {
  const { id } = req.params;
  if (id === req.user.id) throw httpError(400, 'You cannot change the status of your own account.');
  const { data: target } = await supabase.from('profiles').select('id,role,email').eq('id', id).maybeSingle();
  if (!target) throw httpError(404, 'User not found.');
  if (target.role !== 'user' && req.user.profile.role !== 'super_admin') throw httpError(403, 'Only a super administrator can change another administrator.');
  await supabase.from('profiles').update({ status: suspended ? 'suspended' : 'active' }).eq('id', id);
  await supabase.auth.admin.updateUserById(id, { ban_duration: suspended ? '876000h' : 'none' }); // also blocks new sign-ins at the auth layer
  audit(req, { action: suspended ? 'account_suspended' : 'account_reactivated', owner_id: id, entity: 'user', entity_id: id, metadata: { reason: req.body?.reason?.slice?.(0, 200) || null } });
  if (!suspended) notify(id, { type: 'account', title: 'Your account was reactivated', link: '/dashboard' });
  res.json({ ok: true });
}
export const suspend = asyncHandler((req, res) => setStatus(req, res, true));
export const reactivate = asyncHandler((req, res) => setStatus(req, res, false));

export const setRole = asyncHandler(async (req, res) => {
  const { role } = z.object({ role: z.enum(['user', 'admin', 'super_admin']) }).parse(req.body);
  if (req.params.id === req.user.id) throw httpError(400, 'You cannot change your own role.');
  const { data, error } = await supabase.from('profiles').update({ role }).eq('id', req.params.id).select('id').maybeSingle();
  if (error) throw httpError(500, error.message);
  if (!data) throw httpError(404, 'User not found.');
  audit(req, { action: 'role_changed', owner_id: req.params.id, entity: 'user', entity_id: req.params.id, metadata: { role } });
  res.json({ ok: true });
});

export const security = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1), size = 40;
  const since = (h) => new Date(Date.now() - h * 3600000).toISOString();
  const count = (action, h) => supabase.from('audit_logs').select('id', { count: 'exact', head: true }).eq('action', action).gte('created_at', since(h));
  let q = supabase.from('audit_logs').select('id,action,actor_id,owner_id,entity,entity_id,ip,user_agent,metadata,created_at', { count: 'exact' }).order('created_at', { ascending: false }).range((page - 1) * size, page * size - 1);
  const f = String(req.query.filter || 'all');
  const groups = {
    login: ['login_success', 'login_failed'], failed: ['login_failed'], password: ['password_changed'],
    sharing: ['share_link_created', 'share_link_revoked', 'share_password_failed', 'family_share', 'family_revoke', 'family_download'],
    suspicious: ['login_failed', 'share_password_failed', 'admin_access_denied'], admin: ['account_suspended', 'account_reactivated', 'role_changed', 'admin_access_denied'],
  };
  if (groups[f]) q = q.in('action', groups[f]);
  const [logs, failed24, pw24, deny24, share24, logins24] = await Promise.all([q, count('login_failed', 24), count('password_changed', 24), count('admin_access_denied', 24), count('share_password_failed', 24), count('login_success', 24)]);
  const ids = [...new Set((logs.data || []).map((l) => l.actor_id).filter(Boolean))];
  const { data: who } = ids.length ? await supabase.from('profiles').select('id,email').in('id', ids) : { data: [] };
  const em = Object.fromEntries((who || []).map((p) => [p.id, p.email]));
  res.json({
    summary: { failed_logins_24h: failed24.count || 0, successful_logins_24h: logins24.count || 0, password_changes_24h: pw24.count || 0, denied_admin_attempts_24h: deny24.count || 0, failed_link_passwords_24h: share24.count || 0 },
    logs: (logs.data || []).map((l) => ({ ...l, actor_email: em[l.actor_id] || l.metadata?.email || null })), total: logs.count, page, page_size: size,
  });
});

export const storage = asyncHandler(async (req, res) => {
  const { data: ov } = await supabase.rpc('admin_overview');
  const { data: top } = await supabase.from('profiles').select('id,email,full_name,storage_quota_bytes').limit(500);
  const rows = await Promise.all((top || []).map(async (p) => {
    const { data } = await supabase.rpc('owner_overview', { p_owner: p.id });
    return { id: p.id, email: p.email, name: p.full_name, used: Number(data?.storage_used || 0), files: data?.total_files || 0, quota: Number(p.storage_quota_bytes) };
  }));
  res.json({ total_used: Number(ov.total_storage), project_quota: env.projectQuotaBytes, by_group: ov.storage_by_group, uploads: ov.uploads, top_users: rows.sort((a, b) => b.used - a.used).slice(0, 10) });
});

async function timed(fn) { const t = Date.now(); try { const detail = await fn(); return { ok: true, ms: Date.now() - t, detail }; } catch (e) { return { ok: false, ms: Date.now() - t, error: String(e.message || e).slice(0, 160) }; } }

export const health = asyncHandler(async (_req, res) => {
  const [db, st, auth, fe] = await Promise.all([
    timed(async () => { const { error } = await supabase.from('profiles').select('id', { head: true, count: 'exact' }).limit(1); if (error) throw error; }),
    timed(async () => { const { data, error } = await supabase.storage.getBucket(env.bucket); if (error) throw error; if (data.public) throw new Error('Bucket is PUBLIC - must be private'); return 'private bucket reachable'; }),
    timed(async () => { const { error } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1 }); if (error) throw error; }),
    timed(async () => { const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 5000); try { const r = await fetch(env.clientUrl, { method: 'GET', signal: ctl.signal }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return `HTTP ${r.status}`; } finally { clearTimeout(t); } }),
  ]);
  res.json({
    checked_at: new Date().toISOString(),
    backend: { ok: true, uptime_seconds: Math.round(process.uptime()), node: process.version, environment: env.nodeEnv, email_configured: mailConfigured },
    database: db, storage: st, auth, frontend: { ...fe, url: env.clientUrl },
    api_errors: { count_since_restart: recentErrors.length, recent: recentErrors.slice(0, 10) },
  });
});

export const reports = asyncHandler(async (req, res) => {
  let q = supabase.from('abuse_reports').select('id,reason,status,created_at,reporter_id,target_user_id,share_link_id').order('created_at', { ascending: false }).limit(100);
  if (req.query.status) q = q.eq('status', req.query.status);
  const { data, error } = await q;
  if (error) throw httpError(500, error.message);
  const ids = [...new Set(data.flatMap((r) => [r.reporter_id, r.target_user_id]).filter(Boolean))];
  const { data: ps } = ids.length ? await supabase.from('profiles').select('id,email').in('id', ids) : { data: [] };
  const em = Object.fromEntries((ps || []).map((p) => [p.id, p.email]));
  res.json(data.map((r) => ({ ...r, reporter_email: em[r.reporter_id] || null, target_email: em[r.target_user_id] || null })));
});

export const updateReport = asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(['open', 'reviewing', 'resolved', 'dismissed']) }).parse(req.body);
  const { data } = await supabase.from('abuse_reports').update({ status, resolved_by: status === 'resolved' || status === 'dismissed' ? req.user.id : null }).eq('id', req.params.id).select('id').maybeSingle();
  if (!data) throw httpError(404, 'Report not found.');
  audit(req, { action: 'abuse_report_updated', entity: 'abuse_report', entity_id: req.params.id, metadata: { status } });
  res.json({ ok: true });
});
