import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError, cleanBody } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';

const GROUPS = ['property', 'identity', 'education', 'government', 'financial', 'personal'];
const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'custom';

export const listCategories = asyncHandler(async (req, res) => {
  const { data, error } = await supabase.from('document_categories').select('*').or(`owner_id.is.null,owner_id.eq.${req.user.id}`).order('is_system', { ascending: false }).order('name');
  if (error) throw httpError(500, error.message);
  res.json(data);
});

export const createCategory = asyncHandler(async (req, res) => {
  const b = z.object({ name: z.string().trim().min(1).max(80), group_key: z.enum(GROUPS).default('personal') }).parse(req.body);
  const { data, error } = await supabase.from('document_categories').insert({ owner_id: req.user.id, name: b.name, group_key: b.group_key, slug: `${slugify(b.name)}-${Date.now().toString(36)}`, is_system: false }).select().single();
  if (error) throw httpError(400, error.message);
  audit(req, { action: 'category_created', entity: 'category', entity_id: data.id });
  res.status(201).json(data);
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { data } = await supabase.from('document_categories').select('id,is_system').eq('id', req.params.id).eq('owner_id', req.user.id).maybeSingle();
  if (!data || data.is_system) throw httpError(404, 'Custom category not found.');
  await supabase.from('document_categories').delete().eq('id', data.id).eq('owner_id', req.user.id);
  res.json({ ok: true });
});

const folderSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  kind: z.enum(['general', 'property']).default('general'),
  survey_number: z.string().trim().max(80).nullish(),
  location: z.string().trim().max(200).nullish(),
  description: z.string().trim().max(500).nullish(),
});

export const listFolders = asyncHandler(async (req, res) => {
  let q = supabase.from('folders').select('*').eq('owner_id', req.user.id).order('name');
  if (req.query.kind) q = q.eq('kind', req.query.kind);
  const { data, error } = await q;
  if (error) throw httpError(500, error.message);
  const { data: docs } = await supabase.from('documents').select('folder_id').eq('owner_id', req.user.id).is('deleted_at', null).not('folder_id', 'is', null);
  const counts = {};
  (docs || []).forEach((d) => { counts[d.folder_id] = (counts[d.folder_id] || 0) + 1; });
  res.json(data.map((f) => ({ ...f, document_count: counts[f.id] || 0 })));
});

export const createFolder = asyncHandler(async (req, res) => {
  const b = folderSchema.parse(cleanBody(req.body));
  const { data, error } = await supabase.from('folders').insert({ ...b, owner_id: req.user.id }).select().single();
  if (error) throw httpError(400, error.message);
  audit(req, { action: 'folder_created', entity: 'folder', entity_id: data.id });
  res.status(201).json(data);
});

export const updateFolder = asyncHandler(async (req, res) => {
  const b = folderSchema.partial().parse(cleanBody(req.body));
  const { data, error } = await supabase.from('folders').update(b).eq('id', req.params.id).eq('owner_id', req.user.id).select().maybeSingle();
  if (error) throw httpError(400, error.message);
  if (!data) throw httpError(404, 'Folder not found.');
  res.json(data);
});

export const deleteFolder = asyncHandler(async (req, res) => {
  const { data } = await supabase.from('folders').select('id').eq('id', req.params.id).eq('owner_id', req.user.id).maybeSingle();
  if (!data) throw httpError(404, 'Folder not found.');
  await supabase.from('folders').delete().eq('id', data.id).eq('owner_id', req.user.id); // documents stay, folder_id becomes null
  audit(req, { action: 'folder_deleted', entity: 'folder', entity_id: data.id });
  res.json({ ok: true });
});
