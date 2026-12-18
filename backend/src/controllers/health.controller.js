
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/helpers.js';

export const publicHealth = asyncHandler(async (_req, res) => {
  const [dbResult, storageResult] = await Promise.all([
    supabase
      .from('profiles')
      .select('id', { head: true, count: 'exact' })
      .limit(1),

    supabase.storage.getBucket(env.bucket),
  ]);

  const dbError = dbResult.error;
  const storageError = storageResult.error;

  const db = dbError == null;
  const storage = storageError == null;

  const ok = db && storage;

  console.log('DATABASE RESULT:', JSON.stringify(dbResult));
  console.log('DATABASE ERROR:', JSON.stringify(dbError));

  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    database: db,
    storage,
   database_error: dbError ? {
  message: dbError.message,
  code: dbError.code,
  details: dbError.details,
  hint: dbError.hint,
  name: dbError.name,
} : null,
    storage_error: storageError?.message || null,
    storage_bucket: env.bucket,
    time: new Date().toISOString(),
  });
});
