import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';

/** Signed-in users can report abuse (e.g. a family invite or message that looks malicious). */
export const create = asyncHandler(async (req, res) => {
  const b = z.object({ reason: z.string().trim().min(3).max(500), target_email: z.string().email().nullish() }).parse(req.body);
  let target = null;
  if (b.target_email) ({ data: target } = await supabase.from('profiles').select('id').ilike('email', b.target_email).maybeSingle());
  const { error } = await supabase.from('abuse_reports').insert({ reporter_id: req.user.id, target_user_id: target?.id || null, reason: b.reason });
  if (error) throw httpError(500, error.message);
  audit(req, { action: 'abuse_report_filed', entity: 'user', entity_id: target?.id });
  res.status(201).json({ ok: true });
});
