import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError, isoDate, addDays } from '../utils/helpers.js';
import { getUsage } from '../services/documentStore.js';
import { runExpiryReminders } from '../services/reminders.js';

const SELECT = '*, category:document_categories(id,name,slug,group_key)';
const level = (pct) => (pct >= 100 ? 100 : pct >= 90 ? 90 : pct >= 80 ? 80 : pct >= 70 ? 70 : 0);

function storageBlock(usage, quota) {
  const used = Number(usage.storage_used);
  const pct = quota ? (used / quota) * 100 : 0;
  return { used, quota, remaining: Math.max(0, quota - used), percent: Math.round(pct * 10) / 10, warning_level: level(pct) };
}

export const dashboard = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  const quota = Number(req.user.profile.storage_quota_bytes);
  runExpiryReminders(uid).catch(() => {});
  const soon = isoDate(addDays(new Date(), 30));
  const base = () => supabase.from('documents').select(SELECT).eq('owner_id', uid).is('deleted_at', null);

  const [usage, recent, favs, expiring, unread] = await Promise.all([
    getUsage(uid),
    base().order('created_at', { ascending: false }).limit(6),
    base().eq('is_favourite', true).order('updated_at', { ascending: false }).limit(6),
    base().not('expiry_date', 'is', null).lte('expiry_date', soon).order('expiry_date').limit(6),
    supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('owner_id', uid).eq('is_read', false),
  ]);
  for (const r of [recent, favs, expiring]) if (r.error) throw httpError(500, r.error.message);

  res.json({
    totals: { documents: usage.total_documents, folders: usage.folders, favourites: usage.favourites, expiring_soon: usage.expiring_soon, trashed: usage.trashed_documents },
    by_group: usage.by_group,
    storage: { ...storageBlock(usage, quota), by_group: usage.storage_by_group },
    recent: recent.data, favourites: favs.data, expiring: expiring.data,
    unread_notifications: unread.count || 0,
  });
});

export const storage = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  const quota = Number(req.user.profile.storage_quota_bytes);
  const base = () => supabase.from('documents').select('id,title,file_name,file_ext,size_bytes,created_at,deleted_at,category:document_categories(name,group_key)').eq('owner_id', uid);
  const [usage, largest, recent] = await Promise.all([
    getUsage(uid),
    base().order('size_bytes', { ascending: false }).limit(10),
    base().order('created_at', { ascending: false }).limit(10),
  ]);
  res.json({ ...storageBlock(usage, quota), total_files: usage.total_files, trashed: usage.trashed_documents, by_group: usage.storage_by_group, largest: largest.data, recent: recent.data });
});
