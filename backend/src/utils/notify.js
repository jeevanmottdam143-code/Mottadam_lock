import { supabase } from '../config/supabase.js';
import { sendMail, mailConfigured } from './mailer.js';

const FLAG = { expiry: 'notify_expiry', shared: 'notify_sharing', family_invite: 'notify_sharing', upload: 'notify_activity', download: 'notify_activity' };
const EMAIL_TYPES = new Set(['expiry', 'shared', 'family_invite', 'security']);

/** Create an in-app notification (respecting the user's preferences). Returns the row, or null if skipped / duplicate. */
export async function notify(ownerId, { type, title, body = null, link = null, dedupe_key = null }) {
  try {
    const { data: s } = await supabase.from('user_settings').select('*').eq('owner_id', ownerId).maybeSingle();
    const flag = FLAG[type];
    if (flag && s && s[flag] === false) return null;

    const row = { owner_id: ownerId, type, title, body, link, dedupe_key };
    const q = dedupe_key
      ? supabase.from('notifications').upsert(row, { onConflict: 'owner_id,dedupe_key', ignoreDuplicates: true }).select()
      : supabase.from('notifications').insert(row).select();
    const { data, error } = await q;
    if (error) { console.error('[notify]', error.message); return null; }
    const created = data?.[0] || null;

    if (created && s?.notify_email && mailConfigured && EMAIL_TYPES.has(type)) {
      const { data: p } = await supabase.from('profiles').select('email').eq('id', ownerId).maybeSingle();
      if (p?.email) sendMail({ to: p.email, subject: `Mottadams Lock: ${title}`, text: `${title}\n\n${body || ''}\n\nOpen Mottadams Lock to review.` });
    }
    return created;
  } catch (e) { console.error('[notify]', e.message); return null; }
}
