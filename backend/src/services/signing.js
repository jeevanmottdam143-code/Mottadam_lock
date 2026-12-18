import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { httpError } from '../utils/helpers.js';

/** Short-lived signed URL. Permanent public URLs are never produced. */
export async function signedUrl(storagePath, { download = false, fileName } = {}) {
  const { data, error } = await supabase.storage.from(env.bucket).createSignedUrl(storagePath, env.signedUrlTtl, download ? { download: fileName || true } : undefined);
  if (error || !data?.signedUrl) throw httpError(502, 'Could not create a secure link for this file. Please try again.');
  return { url: data.signedUrl, expires_in: env.signedUrlTtl };
}
