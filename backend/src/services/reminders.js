import { supabase } from '../config/supabase.js';
import { isoDate, addDays, daysBetween } from '../utils/helpers.js';
import { notify } from '../utils/notify.js';

const bucketFor = (days) => (days < 0 ? 'expired' : days <= 1 ? '1' : days <= 7 ? '7' : days <= 15 ? '15' : '30');

/** Creates 30/15/7/1-day and expired notifications. Safe to run repeatedly: each bucket is notified once per document and expiry date. */
export async function runExpiryReminders(ownerId = null) {
  const today = isoDate();
  let q = supabase.from('documents').select('id,owner_id,title,expiry_date').is('deleted_at', null).not('expiry_date', 'is', null).lte('expiry_date', isoDate(addDays(new Date(), 30)));
  if (ownerId) q = q.eq('owner_id', ownerId);
  const { data, error } = await q.limit(2000);
  if (error) { console.error('[reminders]', error.message); return 0; }
  let created = 0;
  for (const d of data) {
    const days = daysBetween(d.expiry_date, today);
    const bucket = bucketFor(days);
    const expired = bucket === 'expired';
    const row = await notify(d.owner_id, {
      type: 'expiry',
      title: expired ? `"${d.title}" has expired` : days === 0 ? `"${d.title}" expires today` : `"${d.title}" expires in ${days} day${days === 1 ? '' : 's'}`,
      body: `Expiry date: ${d.expiry_date}. Renew it and update the document details.`,
      link: `/documents/${d.id}`,
      dedupe_key: `expiry:${d.id}:${bucket}:${d.expiry_date}`,
    });
    if (row) created += 1;
  }
  return created;
}

export function startReminderJob() {
  const run = () => runExpiryReminders().then((n) => n && console.log(`[reminders] created ${n} notifications`)).catch((e) => console.error('[reminders]', e.message));
  setTimeout(run, 15000).unref();
  setInterval(run, 6 * 60 * 60 * 1000).unref();
}
