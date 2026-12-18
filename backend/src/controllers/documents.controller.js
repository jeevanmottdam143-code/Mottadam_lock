import path from 'node:path';
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';
import { asyncHandler, httpError, cleanBody, searchTerm, isoDate, addDays } from '../utils/helpers.js';
import { EXT_FILTERS } from '../utils/files.js';
import { audit } from '../utils/audit.js';
import { notify } from '../utils/notify.js';
import { signedUrl } from '../services/signing.js';
import { storeDocument, patchSchema, assertRefs } from '../services/documentStore.js';

const SELECT = '*, category:document_categories(id,name,slug,group_key), folder:folders(id,name,kind,survey_number)';
const SORTS = { name: 'title', created_at: 'created_at', updated_at: 'updated_at', size: 'size_bytes', expiry: 'expiry_date' };

async function getOwned(uid, id) {
  const { data } = await supabase.from('documents').select(SELECT).eq('id', id).eq('owner_id', uid).maybeSingle();
  if (!data) throw httpError(404, 'Document not found.');
  return data;
}

export const list = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  const { q, group, category_id, folder_id, type, from, to, sort = 'created_at', dir = 'desc', view = 'active', favourite, expiring } = req.query;
  const limit = Math.min(Number(req.query.limit) || 200, 500);
  const offset = Math.max(Number(req.query.offset) || 0, 0);

  let query = supabase.from('documents').select(SELECT, { count: 'exact' }).eq('owner_id', uid);
  query = view === 'trash' ? query.not('deleted_at', 'is', null) : query.is('deleted_at', null);
  if (favourite === '1') query = query.eq('is_favourite', true);
  if (expiring === '1') query = query.not('expiry_date', 'is', null).lte('expiry_date', isoDate(addDays(new Date(), 30)));
  if (category_id) query = query.eq('category_id', category_id);
  if (folder_id) query = query.eq('folder_id', folder_id);
  if (type && EXT_FILTERS[type]) query = query.in('file_ext', EXT_FILTERS[type]);
  if (from) query = query.gte('created_at', `${from}T00:00:00Z`);
  if (to) query = query.lte('created_at', `${to}T23:59:59Z`);

  if (group) {
    const { data: cats } = await supabase.from('document_categories').select('id').eq('group_key', group).or(`owner_id.is.null,owner_id.eq.${uid}`);
    query = query.in('category_id', (cats || []).map((c) => c.id));
  }

  const term = searchTerm(q);
  if (term) {
    const { data: fl } = await supabase.from('folders').select('id').eq('owner_id', uid).or(`name.ilike.%${term}%,survey_number.ilike.%${term}%,location.ilike.%${term}%`);
    const parts = ['title', 'file_name', 'description', 'reference_number', 'issuing_authority', 'institution', 'qualification', 'course'].map((c) => `${c}.ilike.%${term}%`);
    if (fl?.length) parts.push(`folder_id.in.(${fl.map((f) => f.id).join(',')})`);
    query = query.or(parts.join(','));
  }

  query = query.order(SORTS[sort] || 'created_at', { ascending: dir === 'asc', nullsFirst: false }).range(offset, offset + limit - 1);
  const { data, error, count } = await query;
  if (error) throw httpError(500, error.message);
  res.json({ documents: data, total: count });
});

export const upload = asyncHandler(async (req, res) => {
  const doc = await storeDocument({ ownerId: req.user.id, uploadedBy: req.user.id, quotaBytes: Number(req.user.profile.storage_quota_bytes), file: req.file, body: cleanBody(req.body) });
  audit(req, { action: 'document_uploaded', entity: 'document', entity_id: doc.id, metadata: { ext: doc.file_ext, size: doc.size_bytes } });
  notify(req.user.id, { type: 'upload', title: 'Document uploaded', body: `"${doc.title}" is now stored securely in your locker.`, link: `/documents/${doc.id}` });
  res.status(201).json(doc);
});

export const get = asyncHandler(async (req, res) => res.json(await getOwned(req.user.id, req.params.id)));

export const update = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  await getOwned(uid, req.params.id);
  const body = patchSchema.parse(cleanBody(req.body));
  await assertRefs(uid, body);
  const { error } = await supabase.from('documents').update(body).eq('id', req.params.id).eq('owner_id', uid);
  if (error) throw httpError(500, error.message);
  audit(req, { action: 'document_updated', entity: 'document', entity_id: req.params.id, metadata: { fields: Object.keys(body) } });
  res.json(await getOwned(uid, req.params.id));
});

export const setFavourite = asyncHandler(async (req, res) => {
  const value = req.body?.value !== false;
  await getOwned(req.user.id, req.params.id);
  await supabase.from('documents').update({ is_favourite: value }).eq('id', req.params.id).eq('owner_id', req.user.id);
  res.json({ is_favourite: value });
});

export const trash = asyncHandler(async (req, res) => {
  await getOwned(req.user.id, req.params.id);
  await supabase.from('documents').update({ deleted_at: new Date().toISOString() }).eq('id', req.params.id).eq('owner_id', req.user.id);
  // a trashed document must not stay reachable through links or family shares
  await supabase.from('share_links').update({ revoked_at: new Date().toISOString() }).eq('document_id', req.params.id).is('revoked_at', null);
  await supabase.from('shared_documents').update({ revoked_at: new Date().toISOString() }).eq('document_id', req.params.id).is('revoked_at', null);
  audit(req, { action: 'document_trashed', entity: 'document', entity_id: req.params.id });
  res.json({ ok: true });
});

export const restore = asyncHandler(async (req, res) => {
  await getOwned(req.user.id, req.params.id);
  await supabase.from('documents').update({ deleted_at: null }).eq('id', req.params.id).eq('owner_id', req.user.id);
  audit(req, { action: 'document_restored', entity: 'document', entity_id: req.params.id });
  res.json({ ok: true });
});

export const destroy = asyncHandler(async (req, res) => {
  const doc = await getOwned(req.user.id, req.params.id);
  if (!doc.deleted_at) throw httpError(400, 'Move the document to Trash before deleting it permanently.');
  const { error: rmErr } = await supabase.storage.from(env.bucket).remove([doc.storage_path]);
  if (rmErr) throw httpError(502, `Could not remove the stored file: ${rmErr.message}`);
  await supabase.from('documents').delete().eq('id', doc.id).eq('owner_id', req.user.id);
  audit(req, { action: 'document_deleted_permanently', entity: 'document', entity_id: doc.id });
  res.json({ ok: true });
});

export const fileUrl = asyncHandler(async (req, res) => {
  const doc = await getOwned(req.user.id, req.params.id);
  const download = req.query.download === '1';
  const out = await signedUrl(doc.storage_path, { download, fileName: doc.file_name });
  audit(req, { action: download ? 'document_downloaded' : 'document_viewed', entity: 'document', entity_id: doc.id });
  res.json({ ...out, file_name: doc.file_name, mime_type: doc.mime_type, ext: path.extname(doc.file_name).slice(1) });
});
