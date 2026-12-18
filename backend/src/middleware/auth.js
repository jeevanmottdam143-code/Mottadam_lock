import { supabase } from '../config/supabase.js';
import { httpError, asyncHandler } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';

const lastSeen = new Map();

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw httpError(401, 'Please sign in to continue.', 'NO_SESSION');

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) throw httpError(401, 'Your session has expired. Please sign in again.', 'BAD_SESSION');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).maybeSingle();
  if (!profile) throw httpError(401, 'Account profile not found.', 'NO_PROFILE');
  if (profile.status === 'suspended') throw httpError(403, 'This account has been suspended. Contact support if you think this is a mistake.', 'SUSPENDED');

  // throttle "last seen" writes to once per 10 minutes per user
  const now = Date.now();
  if (now - (lastSeen.get(profile.id) || 0) > 600000) {
    lastSeen.set(profile.id, now);
    supabase.from('profiles').update({ last_seen_at: new Date().toISOString() }).eq('id', profile.id).then(() => {});
  }

  req.user = { id: profile.id, email: (data.user.email || profile.email || '').toLowerCase(), emailVerified: Boolean(data.user.email_confirmed_at), lastSignInAt: data.user.last_sign_in_at, profile };
  next();
});

export const requireAdmin = (req, _res, next) => {
  const role = req.user?.profile?.role;
  if (role !== 'admin' && role !== 'super_admin') {
    audit(req, { action: 'admin_access_denied', entity: 'route', entity_id: req.originalUrl.slice(0, 120) });
    return next(httpError(403, 'Administrator access is required.', 'NOT_ADMIN'));
  }
  next();
};

export const requireSuperAdmin = (req, _res, next) =>
  req.user?.profile?.role === 'super_admin' ? next() : next(httpError(403, 'Only a super administrator can do this.', 'NOT_SUPER_ADMIN'));
