import { z } from 'zod';
import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError, cleanBody } from '../utils/helpers.js';
import { audit } from '../utils/audit.js';
import { notify } from '../utils/notify.js';
import { signedUrl } from '../services/signing.js';
import { storeDocument } from '../services/documentStore.js';

const RANK = { view: 1, download: 2, upload: 3, manage: 4 };
const ROLES = ['spouse', 'parent', 'child', 'sibling', 'relative', 'other'];
const PERMS = ['view', 'download', 'upload', 'manage'];

const names = async (ids) => {
  const uniq = [...new Set(ids.filter(Boolean))];
  if (!uniq.length) return {};
  const { data } = await supabase.from('profiles').select('id,full_name,email').in('id', uniq);
  return Object.fromEntries((data || []).map((p) => [p.id, p.full_name || p.email]));
};

async function ownedGroup(uid, id) {
  const { data } = await supabase.from('family_groups').select('*').eq('id', id).eq('owner_id', uid).maybeSingle();
  if (!data) throw httpError(404, 'Family group not found.');
  return data;
}

export const overview = asyncHandler(async (req, res) => {
  const uid = req.user.id, email = req.user.email;
  const [owned, memberOf, invites, sharesByMe, history] = await Promise.all([
    supabase.from('family_groups').select('*, members:family_members(*)').eq('owner_id', uid).order('created_at'),
    supabase.from('family_members').select('*, group:family_groups(id,name,owner_id)').eq('user_id', uid).eq('status', 'active'),
    supabase.from('family_members').select('*, group:family_groups(id,name,owner_id)').ilike('email', email).eq('status', 'pending'),
    supabase.from('shared_documents').select('*, document:documents(id,title,file_ext), member:family_members(id,email,user_id)').eq('owner_id', uid).is('revoked_at', null).order('created_at', { ascending: false }),
    supabase.from('audit_logs').select('id,action,entity_id,metadata,created_at,actor_id').eq('owner_id', uid).like('action', 'family_%').order('created_at', { ascending: false }).limit(40),
  ]);
  const nm = await names([...(memberOf.data || []).map((m) => m.group?.owner_id), ...(invites.data || []).map((m) => m.group?.owner_id), ...(owned.data || []).flatMap((g) => g.members.map((m) => m.user_id)), ...(history.data || []).map((h) => h.actor_id)]);
  res.json({
    owned: (owned.data || []).map((g) => ({ ...g, members: g.members.map((m) => ({ ...m, name: nm[m.user_id] || null })) })),
    memberOf: (memberOf.data || []).map((m) => ({ ...m, owner_name: nm[m.group?.owner_id] || null })),
    invitations: (invites.data || []).map((m) => ({ ...m, owner_name: nm[m.group?.owner_id] || null })),
    sharesByMe: sharesByMe.data || [],
    history: (history.data || []).map((h) => ({ ...h, actor_name: nm[h.actor_id] || null })),
  });
});

export const createGroup = asyncHandler(async (req, res) => {
  const { name } = z.object({ name: z.string().trim().min(1).max(80) }).parse(req.body);
  const { count } = await supabase.from('family_groups').select('id', { count: 'exact', head: true }).eq('owner_id', req.user.id);
  if ((count || 0) >= 5) throw httpError(400, 'You can create up to 5 family groups.');
  const { data, error } = await supabase.from('family_groups').insert({ owner_id: req.user.id, name }).select().single();
  if (error) throw httpError(500, error.message);
  audit(req, { action: 'family_group_created', entity: 'family_group', entity_id: data.id });
  res.status(201).json(data);
});

export const deleteGroup = asyncHandler(async (req, res) => {
  const g = await ownedGroup(req.user.id, req.params.id);
  await supabase.from('family_groups').delete().eq('id', g.id).eq('owner_id', req.user.id);
  audit(req, { action: 'family_group_deleted', entity: 'family_group', entity_id: g.id });
  res.json({ ok: true });
});

export const invite = asyncHandler(async (req, res) => {
  const b = z.object({ email: z.string().trim().toLowerCase().email(), role: z.enum(ROLES).default('other'), permission: z.enum(PERMS).default('view') }).parse(req.body);
  const g = await ownedGroup(req.user.id, req.params.id);
  if (b.email === req.user.email) throw httpError(400, 'You cannot invite yourself.');
  const { count } = await supabase.from('family_members').select('id', { count: 'exact', head: true }).eq('group_id', g.id);
  if ((count || 0) >= 20) throw httpError(400, 'A family group can have up to 20 members.');
  const { data, error } = await supabase.from('family_members').insert({ group_id: g.id, owner_id: req.user.id, email: b.email, role: b.role, permission: b.permission }).select().single();
  if (error) throw httpError(error.code === '23505' ? 409 : 500, error.code === '23505' ? 'This person has already been invited.' : error.message);
  const { data: target } = await supabase.from('profiles').select('id').ilike('email', b.email).maybeSingle();
  if (target) await notify(target.id, { type: 'family_invite', title: 'Family locker invitation', body: `${req.user.profile.full_name || req.user.email} invited you to "${g.name}".`, link: '/family' });
  audit(req, { action: 'family_invited', entity: 'family_member', entity_id: data.id, metadata: { permission: b.permission } });
  res.status(201).json({ ...data, registered: Boolean(target) });
});

export const respondInvite = (accept) => asyncHandler(async (req, res) => {
  const { data: m } = await supabase.from('family_members').select('*, group:family_groups(name,owner_id)').eq('id', req.params.id).ilike('email', req.user.email).eq('status', 'pending').maybeSingle();
  if (!m) throw httpError(404, 'Invitation not found.');
  if (accept) {
    await supabase.from('family_members').update({ user_id: req.user.id, status: 'active', joined_at: new Date().toISOString() }).eq('id', m.id);
    await notify(m.group.owner_id, { type: 'family_invite', title: 'Invitation accepted', body: `${req.user.profile.full_name || req.user.email} joined "${m.group.name}".`, link: '/family' });
  } else await supabase.from('family_members').delete().eq('id', m.id);
  audit(req, { action: accept ? 'family_invite_accepted' : 'family_invite_declined', owner_id: m.owner_id, entity: 'family_member', entity_id: m.id });
  res.json({ ok: true });
});

export const updateMember = asyncHandler(async (req, res) => {
  const b = z.object({ role: z.enum(ROLES).optional(), permission: z.enum(PERMS).optional() }).parse(req.body);
  const { data: m } = await supabase.from('family_members').update(b).eq('id', req.params.id).eq('owner_id', req.user.id).select().maybeSingle();
  if (!m) throw httpError(404, 'Member not found.');
  if (b.permission && RANK[b.permission] < RANK.download) await supabase.from('shared_documents').update({ permission: 'view' }).eq('member_id', m.id).eq('permission', 'download');
  audit(req, { action: 'family_permission_changed', entity: 'family_member', entity_id: m.id, metadata: b });
  res.json(m);
});

export const removeMember = asyncHandler(async (req, res) => {
  const { data: m } = await supabase.from('family_members').select('*').eq('id', req.params.id).maybeSingle();
  if (!m || (m.owner_id !== req.user.id && m.user_id !== req.user.id)) throw httpError(404, 'Member not found.');
  await supabase.from('family_members').delete().eq('id', m.id); // shares cascade
  audit(req, { action: m.owner_id === req.user.id ? 'family_member_removed' : 'family_left', owner_id: m.owner_id, entity: 'family_member', entity_id: m.id });
  res.json({ ok: true });
});

export const share = asyncHandler(async (req, res) => {
  const b = z.object({ document_id: z.string().uuid(), member_id: z.string().uuid(), permission: z.enum(['view', 'download']).default('view') }).parse(req.body);
  const [{ data: doc }, { data: m }] = await Promise.all([
    supabase.from('documents').select('id,title').eq('id', b.document_id).eq('owner_id', req.user.id).is('deleted_at', null).maybeSingle(),
    supabase.from('family_members').select('*').eq('id', b.member_id).eq('owner_id', req.user.id).maybeSingle(),
  ]);
  if (!doc) throw httpError(404, 'Document not found.');
  if (!m) throw httpError(404, 'Family member not found.');
  if (m.status !== 'active' || !m.user_id) throw httpError(400, 'This person has not accepted the invitation yet.');
  if (b.permission === 'download' && RANK[m.permission] < RANK.download) throw httpError(400, `This member's permission level is "${m.permission}". Raise it to "download" or higher first.`);
  const { data, error } = await supabase.from('shared_documents').upsert({ owner_id: req.user.id, document_id: doc.id, group_id: m.group_id, member_id: m.id, permission: b.permission, revoked_at: null }, { onConflict: 'document_id,member_id' }).select().single();
  if (error) throw httpError(500, error.message);
  await notify(m.user_id, { type: 'shared', title: 'A document was shared with you', body: `${req.user.profile.full_name || req.user.email} shared "${doc.title}" (${b.permission}).`, link: '/shared' });
  audit(req, { action: 'family_share', entity: 'document', entity_id: doc.id, metadata: { member: m.id, permission: b.permission } });
  res.status(201).json(data);
});

export const revokeShare = asyncHandler(async (req, res) => {
  const { data: s } = await supabase.from('shared_documents').select('*').eq('id', req.params.id).maybeSingle();
  if (!s) throw httpError(404, 'Share not found.');
  let allowed = s.owner_id === req.user.id;
  if (!allowed) { // a member with "manage" rights in this group may also revoke
    const { data: m } = await supabase.from('family_members').select('permission').eq('group_id', s.group_id).eq('user_id', req.user.id).eq('status', 'active').maybeSingle();
    allowed = m?.permission === 'manage';
  }
  if (!allowed) throw httpError(403, 'You do not have permission to revoke this share.');
  await supabase.from('shared_documents').update({ revoked_at: new Date().toISOString() }).eq('id', s.id);
  audit(req, { action: 'family_revoke', owner_id: s.owner_id, entity: 'document', entity_id: s.document_id });
  res.json({ ok: true });
});

export const sharedWithMe = asyncHandler(async (req, res) => {
  const { data: ms } = await supabase.from('family_members').select('id,permission').eq('user_id', req.user.id).eq('status', 'active');
  if (!ms?.length) return res.json([]);
  const { data } = await supabase.from('shared_documents').select('id,permission,created_at,owner_id,document:documents(id,title,file_name,file_ext,size_bytes,expiry_date,deleted_at)').in('member_id', ms.map((m) => m.id)).is('revoked_at', null).order('created_at', { ascending: false });
  const nm = await names((data || []).map((s) => s.owner_id));
  res.json((data || []).filter((s) => s.document && !s.document.deleted_at).map((s) => ({ ...s, owner_name: nm[s.owner_id] || null })));
});

export const sharedUrl = asyncHandler(async (req, res) => {
  const download = req.query.download === '1';
  const { data: s } = await supabase.from('shared_documents').select('*, document:documents(id,title,storage_path,file_name,mime_type,deleted_at)').eq('id', req.params.id).is('revoked_at', null).maybeSingle();
  if (!s || !s.document || s.document.deleted_at) throw httpError(404, 'This shared document is no longer available.');
  const { data: m } = await supabase.from('family_members').select('id').eq('id', s.member_id).eq('user_id', req.user.id).eq('status', 'active').maybeSingle();
  if (!m) throw httpError(403, 'This document is not shared with you.');
  if (download && s.permission !== 'download') throw httpError(403, 'The owner shared this document as view-only.');
  const out = await signedUrl(s.document.storage_path, { download, fileName: s.document.file_name });
  audit(req, { action: download ? 'family_download' : 'family_view', owner_id: s.owner_id, entity: 'document', entity_id: s.document.id });
  if (download) notify(s.owner_id, { type: 'download', title: 'A family member downloaded a document', body: `${req.user.profile.full_name || req.user.email} downloaded "${s.document.title}".`, link: '/family' });
  res.json({ ...out, file_name: s.document.file_name, mime_type: s.document.mime_type });
});

/** A member with "upload"/"manage" permission may add documents to the owner's "Family uploads" folder. */
export const familyUpload = asyncHandler(async (req, res) => {
  const { data: m } = await supabase.from('family_members').select('*, group:family_groups(name,owner_id)').eq('group_id', req.params.groupId).eq('user_id', req.user.id).eq('status', 'active').maybeSingle();
  if (!m || RANK[m.permission] < RANK.upload) throw httpError(403, 'The owner has not allowed you to upload to this family locker.');
  const ownerId = m.group.owner_id;
  let { data: folder } = await supabase.from('folders').select('id').eq('owner_id', ownerId).eq('name', 'Family uploads').maybeSingle();
  if (!folder) ({ data: folder } = await supabase.from('folders').insert({ owner_id: ownerId, name: 'Family uploads', kind: 'general', description: 'Documents added by family members' }).select('id').single());
  const { data: owner } = await supabase.from('profiles').select('storage_quota_bytes').eq('id', ownerId).single();
  const doc = await storeDocument({ ownerId, uploadedBy: req.user.id, quotaBytes: Number(owner.storage_quota_bytes), file: req.file, body: { ...cleanBody(req.body), category_id: null, folder_id: folder.id } });
  audit(req, { action: 'family_upload', owner_id: ownerId, entity: 'document', entity_id: doc.id });
  notify(ownerId, { type: 'upload', title: 'A family member uploaded a document', body: `${req.user.profile.full_name || req.user.email} added "${doc.title}" to your locker.`, link: `/documents/${doc.id}` });
  res.status(201).json({ id: doc.id, title: doc.title });
});
