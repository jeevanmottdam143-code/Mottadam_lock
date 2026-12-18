import { supabase } from '../config/supabase.js';

/** Fire-and-forget audit trail entry. Never include document contents or secrets in metadata. */
export function audit(req, { action, entity = null, entity_id = null, owner_id, actor_id, metadata = {} }) {
  const row = {
    actor_id: actor_id === undefined ? req?.user?.id ?? null : actor_id,
    owner_id: owner_id === undefined ? req?.user?.id ?? null : owner_id,
    action, entity, entity_id: entity_id ? String(entity_id) : null,
    ip: req?.ip || null,
    user_agent: req?.headers?.['user-agent']?.slice(0, 300) || null,
    metadata,
  };
  supabase.from('audit_logs').insert(row).then(({ error }) => { if (error) console.error('[audit] failed:', error.message); });
}
