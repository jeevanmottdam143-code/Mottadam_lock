import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError } from '../utils/helpers.js';
import { runExpiryReminders } from '../services/reminders.js';

export const list = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  if (req.query.refresh === '1') await runExpiryReminders(uid);
  let q = supabase.from('notifications').select('*').eq('owner_id', uid).order('created_at', { ascending: false }).limit(150);
  if (req.query.unread === '1') q = q.eq('is_read', false);
  if (req.query.type) q = q.eq('type', req.query.type);
  const { data, error } = await q;
  if (error) throw httpError(500, error.message);
  const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('owner_id', uid).eq('is_read', false);
  res.json({ notifications: data, unread: count || 0 });
});

export const markRead = asyncHandler(async (req, res) => {
  await supabase.from('notifications').update({ is_read: true }).eq('id', req.params.id).eq('owner_id', req.user.id);
  res.json({ ok: true });
});
export const markAllRead = asyncHandler(async (req, res) => {
  await supabase.from('notifications').update({ is_read: true }).eq('owner_id', req.user.id).eq('is_read', false);
  res.json({ ok: true });
});
export const remove = asyncHandler(async (req, res) => {
  await supabase.from('notifications').delete().eq('id', req.params.id).eq('owner_id', req.user.id);
  res.json({ ok: true });
});
export const removeAll = asyncHandler(async (req, res) => {
  await supabase.from('notifications').delete().eq('owner_id', req.user.id);
  res.json({ ok: true });
});
