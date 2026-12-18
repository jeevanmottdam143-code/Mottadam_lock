import path from 'node:path';
import crypto from 'node:crypto';
import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { ALLOWED_EXT, signatureMatches, fixFileName } from '../utils/files.js';
import { httpError } from '../utils/helpers.js';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Dates must be YYYY-MM-DD');
const txt = (n) => z.string().trim().max(n).nullish();

export const metaSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: txt(2000),
  category_id: z.string().uuid().nullish(),
  folder_id: z.string().uuid().nullish(),
  issue_date: date.nullish(),
  expiry_date: date.nullish(),
  issuing_authority: txt(200),
  reference_number: txt(100),
  institution: txt(200),
  academic_year: txt(20),
  qualification: txt(100),
  course: txt(100),
});
export const patchSchema = metaSchema.partial();

/** Make sure category / folder references belong to this user (or are system categories). */
export async function assertRefs(ownerId, b) {
  if (b.category_id) {
    const { data } = await supabase.from('document_categories').select('id,owner_id').eq('id', b.category_id).maybeSingle();
    if (!data || (data.owner_id && data.owner_id !== ownerId)) throw httpError(400, 'That category does not exist.');
  }
  if (b.folder_id) {
    const { data } = await supabase.from('folders').select('id').eq('id', b.folder_id).eq('owner_id', ownerId).maybeSingle();
    if (!data) throw httpError(400, 'That folder does not exist.');
  }
  if (b.issue_date && b.expiry_date && b.expiry_date < b.issue_date) throw httpError(400, 'The expiry date must be after the issue date.');
}

export async function getUsage(ownerId) {
  const { data, error } = await supabase.rpc('owner_overview', { p_owner: ownerId });
  if (error) throw httpError(500, `Could not read storage usage: ${error.message}`);
  return data;
}

/**
 * Validate and store one uploaded file in the private bucket, then write its metadata row.
 * ownerId = whose locker receives it, uploadedBy = who did the uploading.
 */
export async function storeDocument({ ownerId, uploadedBy, quotaBytes, file, body }) {
  if (!file) throw httpError(400, 'No file was received.');
  const originalName = fixFileName(file.originalname || 'document');
  const ext = path.extname(originalName).slice(1).toLowerCase();
  if (!ALLOWED_EXT[ext]) throw httpError(415, `".${ext || 'unknown'}" files are not supported. Allowed types: ${Object.keys(ALLOWED_EXT).join(', ').toUpperCase()}.`);
  if (file.size > env.maxFileBytes) throw httpError(413, `This file is ${(file.size / 1048576).toFixed(1)} MB. The limit is ${env.maxFileBytes / 1048576} MB per file.`);
  if (!signatureMatches(ext, file.buffer)) throw httpError(415, `The content of this file does not look like a real .${ext} file, so it was rejected.`);

  const fallbackTitle = path.basename(originalName, path.extname(originalName)).slice(0, 200);
  const meta = metaSchema.parse({ ...body, title: body.title || fallbackTitle });
  await assertRefs(ownerId, meta);

  const usage = await getUsage(ownerId);
  if (Number(usage.storage_used) + file.size > quotaBytes) {
    const left = Math.max(0, quotaBytes - Number(usage.storage_used));
    throw httpError(413, `Not enough storage. This file needs ${(file.size / 1048576).toFixed(1)} MB but only ${(left / 1048576).toFixed(1)} MB is left. Delete files permanently (including Trash) to free space.`, 'QUOTA');
  }

  const storagePath = `${ownerId}/${crypto.randomUUID()}.${ext}`;
  const { error: upErr } = await supabase.storage.from(env.bucket).upload(storagePath, file.buffer, { contentType: ALLOWED_EXT[ext], upsert: false });
  if (upErr) throw httpError(502, `Storage upload failed: ${upErr.message}`);

  const { data, error } = await supabase.from('documents').insert({
    ...meta, owner_id: ownerId, uploaded_by: uploadedBy, file_name: originalName, file_ext: ext,
    mime_type: ALLOWED_EXT[ext], size_bytes: file.size, storage_path: storagePath,
  }).select('*, category:document_categories(id,name,slug,group_key), folder:folders(id,name,kind)').single();
  if (error) {
    await supabase.storage.from(env.bucket).remove([storagePath]);
    throw httpError(500, `Could not save document details: ${error.message}`);
  }
  return data;
}
