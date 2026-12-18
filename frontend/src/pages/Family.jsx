import { useRef, useState } from 'react';
import { Users, Plus, Mail, Trash2, Upload, Check, X, UserPlus, History, Share2, LogOut } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import { api, get, post, patch, del, errMsg } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { FAMILY_ROLES, FAMILY_PERMS } from '../utils/constants.js';
import { timeAgo, initials } from '../utils/format.js';

const ACTION_LABEL = { family_share: 'Shared a document', family_revoke: 'Revoked access', family_download: 'Downloaded a document', family_view: 'Viewed a document', family_invited: 'Invited a member', family_invite_accepted: 'Accepted an invitation', family_invite_declined: 'Declined an invitation', family_member_removed: 'Removed a member', family_left: 'Left the group', family_permission_changed: 'Changed permissions', family_upload: 'Uploaded a document', family_group_created: 'Created a group', family_group_deleted: 'Deleted a group' };

export default function Family() {
  const { t } = useLang();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => get('/family'), []);
  const [groupName, setGroupName] = useState('');
  const [invite, setInvite] = useState(null); // {groupId,email,role,permission}
  const [confirm, setConfirm] = useState(null); // {title,message,run}
  const [busy, setBusy] = useState(false);
  const upRef = useRef(null);
  const [upGroup, setUpGroup] = useState(null);

  const run = async (fn, ok) => { try { await fn(); if (ok) toast.success(ok); reload(true); } catch (e) { toast.error(errMsg(e)); } };
  const createGroup = (e) => { e.preventDefault(); run(async () => { await post('/family/groups', { name: groupName }); setGroupName(''); }, 'Family group created'); };
  const sendInvite = async () => { setBusy(true); try { const r = await post(`/family/groups/${invite.groupId}/invite`, { email: invite.email, role: invite.role, permission: invite.permission }); toast.success(r.registered ? 'Invitation sent' : 'Invitation saved. They will see it after they register with this email.'); setInvite(null); reload(true); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const uploadFamily = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f || !upGroup) return;
    const fd = new FormData(); fd.append('file', f);
    try { await api.post(`/family/groups/${upGroup}/upload`, fd, { timeout: 0 }); toast.success('Uploaded to the family locker'); } catch (er) { toast.error(errMsg(er)); }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader icon={Users} title={t('nav_family')} subtitle="Share only what you choose. Every member keeps a separate private locker." />
      <div className="text-xs bg-sky-50 border border-sky-100 text-navy rounded-xl px-4 py-3 leading-relaxed"><b>How access works:</b> a member never sees your documents automatically. You pick each document to share, as view-only or download. Member permission sets the most they can do: <i>View</i>, <i>Download</i>, <i>Upload</i> (add files to your “Family uploads” folder) or <i>Manage</i> (also revoke shares in the group).</div>
      {loading ? <LoadingSkeleton variant="rows" count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : (<>
        {data.invitations.length > 0 && (
          <section className="card p-5 border-sky-200"><h2 className="font-bold text-navy mb-3">{t('pending_invites')}</h2>
            <ul className="divide-y divide-line">{data.invitations.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 py-3"><Mail className="text-sky" size={18} /><div className="flex-1 min-w-0 text-sm"><b>{i.owner_name || 'Someone'}</b> invited you to <b>“{i.group?.name}”</b><div className="text-xs text-ink-soft">Role: {i.role} · Allowed: {t(`perm_${i.permission}`)}</div></div>
                <button className="btn-primary btn-sm" onClick={() => run(() => post(`/family/invitations/${i.id}/accept`), 'You joined the family group')}><Check size={14} />Accept</button><button className="btn-ghost btn-sm" onClick={() => run(() => post(`/family/invitations/${i.id}/decline`), 'Invitation declined')}><X size={14} />Decline</button></li>))}</ul></section>)}

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-extrabold text-navy text-lg">My family groups</h2>
            <form onSubmit={createGroup} className="flex gap-2"><input required maxLength={80} className="input !py-2 w-48" placeholder="e.g. Mottadams family" value={groupName} onChange={(e) => setGroupName(e.target.value)} /><button className="btn-primary btn-sm"><Plus size={15} />{t('family_create')}</button></form></div>
          {data.owned.length === 0 ? <div className="card"><EmptyState icon={Users} title="No family group yet" hint="Create a group, invite relatives by email, then share individual documents with them." /></div>
            : data.owned.map((g) => (
              <div key={g.id} className="card">
                <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-line"><div><h3 className="font-bold text-navy">{g.name}</h3><p className="text-xs text-ink-soft">{g.members.length} member{g.members.length === 1 ? '' : 's'}</p></div>
                  <div className="flex gap-2"><button className="btn-primary btn-sm" onClick={() => setInvite({ groupId: g.id, email: '', role: 'other', permission: 'view' })}><UserPlus size={15} />{t('family_invite')}</button><button className="btn-ghost btn-sm !text-red-600" onClick={() => setConfirm({ title: 'Delete group', message: `“${g.name}” and all of its shares will be removed. Nobody will keep access to your documents.`, run: () => run(() => del(`/family/groups/${g.id}`), 'Group deleted') })}><Trash2 size={14} /></button></div></div>
                {g.members.length === 0 ? <p className="text-sm text-ink-soft p-5">No members yet.</p> : <ul className="divide-y divide-line">{g.members.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5"><span className="w-10 h-10 rounded-xl bg-sky-50 text-sky text-xs font-bold grid place-items-center">{initials(m.name || m.email)}</span>
                    <div className="min-w-0 flex-1"><div className="text-sm font-bold text-navy truncate">{m.name || m.email}</div><div className="text-xs text-ink-soft truncate">{m.email} · {m.status === 'pending' ? <span className="text-amber-600 font-semibold">Pending</span> : 'Active'}</div></div>
                    <select aria-label="Relationship" className="input !w-auto !py-1.5 !text-xs capitalize" value={m.role} onChange={(e) => run(() => patch(`/family/members/${m.id}`, { role: e.target.value }))}>{FAMILY_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select>
                    <select aria-label="Permission" className="input !w-auto !py-1.5 !text-xs" value={m.permission} onChange={(e) => run(() => patch(`/family/members/${m.id}`, { permission: e.target.value }), 'Permission updated')}>{FAMILY_PERMS.map((p) => <option key={p} value={p}>{t(`perm_${p}`)}</option>)}</select>
                    <button aria-label="Remove member" className="p-2 text-red-500 hover:bg-red-50 rounded-lg" onClick={() => setConfirm({ title: 'Remove member', message: `${m.name || m.email} will lose access to everything you shared.`, run: () => run(() => del(`/family/members/${m.id}`), 'Member removed') })}><Trash2 size={16} /></button></li>))}</ul>}
              </div>))}
        </section>

        {data.memberOf.length > 0 && (
          <section className="card p-5"><h2 className="font-bold text-navy mb-3">Groups I belong to</h2>
            <ul className="divide-y divide-line">{data.memberOf.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 py-3"><div className="flex-1 min-w-0 text-sm"><b>{m.group?.name}</b> <span className="text-ink-soft">· owner {m.owner_name || 'unknown'}</span><div className="text-xs text-ink-soft">Your permission: {t(`perm_${m.permission}`)}</div></div>
                {(m.permission === 'upload' || m.permission === 'manage') && <button className="btn-ghost btn-sm" onClick={() => { setUpGroup(m.group_id); upRef.current.click(); }}><Upload size={14} />Upload to their locker</button>}
                <button className="btn-ghost btn-sm !text-red-600" onClick={() => setConfirm({ title: 'Leave group', message: 'You will lose access to documents shared through this group.', run: () => run(() => del(`/family/members/${m.id}`), 'You left the group') })}><LogOut size={14} />Leave</button></li>))}</ul>
            <input ref={upRef} type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.xls,.xlsx,.ppt,.pptx" onChange={uploadFamily} /></section>)}

        <section className="card p-5"><h2 className="font-bold text-navy mb-3 flex items-center gap-2"><Share2 size={17} className="text-sky" />Documents I shared</h2>
          {data.sharesByMe.length === 0 ? <p className="text-sm text-ink-soft py-4">Nothing shared yet. Open any document, choose Share, then Family Locker.</p> : <ul className="divide-y divide-line">{data.sharesByMe.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm"><div className="flex-1 min-w-0"><b className="truncate block">{s.document?.title}</b><span className="text-xs text-ink-soft">with {s.member?.email} · {t(`perm_${s.permission}`)}</span></div><button className="btn-ghost btn-sm" onClick={() => run(() => del(`/family/share/${s.id}`), 'Access revoked')}>{t('revoke')}</button></li>))}</ul>}
        </section>

        <section className="card p-5"><h2 className="font-bold text-navy mb-3 flex items-center gap-2"><History size={17} className="text-sky" />{t('shared_history')}</h2>
          {data.history.length === 0 ? <p className="text-sm text-ink-soft py-4">No family activity yet.</p> : <ul className="divide-y divide-line">{data.history.map((h) => <li key={h.id} className="flex justify-between gap-3 py-2.5 text-sm"><span>{ACTION_LABEL[h.action] || h.action}{h.actor_name ? <span className="text-ink-soft"> · {h.actor_name}</span> : ''}</span><span className="text-xs text-ink-faint whitespace-nowrap">{timeAgo(h.created_at)}</span></li>)}</ul>}
        </section></>)}

      <Modal open={Boolean(invite)} onClose={() => setInvite(null)} title={t('family_invite')} footer={<><button className="btn-ghost" onClick={() => setInvite(null)}>{t('cancel')}</button><button className="btn-primary" disabled={busy || !invite?.email} onClick={sendInvite}>{busy ? '…' : 'Send invitation'}</button></>}>
        {invite && <div className="space-y-4"><div><label className="label">Email address *</label><input type="email" autoFocus className="input" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} placeholder="name@example.com" /></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">Relationship</label><select className="input capitalize" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>{FAMILY_ROLES.map((r) => <option key={r}>{r}</option>)}</select></div>
            <div><label className="label">Permission level</label><select className="input" value={invite.permission} onChange={(e) => setInvite({ ...invite, permission: e.target.value })}>{FAMILY_PERMS.map((p) => <option key={p} value={p}>{t(`perm_${p}`)}</option>)}</select></div></div>
          <p className="text-xs text-ink-faint">The person must create an account with this email and accept the invitation. Nothing is shared until you choose documents.</p></div>}
      </Modal>
      <ConfirmationModal open={Boolean(confirm)} title={confirm?.title} message={confirm?.message} confirmLabel="Confirm" onClose={() => setConfirm(null)} onConfirm={() => confirm.run()} />
    </div>
  );
}
