import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { UserCog, Ban, RotateCcw, ShieldCheck } from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import SearchBar from '../../components/SearchBar.jsx';
import Modal from '../../components/Modal.jsx';
import ConfirmationModal from '../../components/ConfirmationModal.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingSkeleton from '../../components/LoadingSkeleton.jsx';
import { get, post, patch, errMsg } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatBytes, formatDate, formatDateTime, timeAgo } from '../../utils/format.js';
import { EVENT_LABEL } from './AdminDashboard.jsx';

export default function AdminUsers() {
  const toast = useToast();
  const { profile, isSuperAdmin } = useAuth();
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const status = sp.get('status') || '';
  const { data, loading, error, reload } = useAsync(() => get('/admin/users', { q, status: status || undefined, page }), [q, status, page]);
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const open = async (u) => { try { setDetail(await get(`/admin/users/${u.id}`)); } catch (e) { toast.error(errMsg(e)); } };
  const act = async (fn, ok) => { try { await fn(); toast.success(ok); reload(true); setDetail(null); } catch (e) { toast.error(errMsg(e)); } };
  const canTouch = (u) => u.id !== profile.id && (u.role === 'user' || isSuperAdmin);

  return (
    <div className="space-y-5">
      <PageHeader icon={UserCog} title="User management" subtitle="Account information only. Administrators cannot open private documents." />
      <div className="flex flex-wrap gap-3"><SearchBar className="flex-1 min-w-[220px]" value={q} live onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search name or email" />
        <select className="input !w-auto" value={status} onChange={(e) => { setSp(e.target.value ? { status: e.target.value } : {}); setPage(1); }}><option value="">All accounts</option><option value="active">Active</option><option value="suspended">Suspended</option></select></div>
      {loading ? <LoadingSkeleton variant="rows" /> : error ? <ErrorState message={error} onRetry={reload} /> : data.users.length === 0 ? <div className="card"><EmptyState icon={UserCog} title="No users match" /></div>
        : <div className="card overflow-x-auto"><table className="w-full min-w-[760px]"><thead className="bg-mist/60 border-b border-line"><tr><th className="th">User</th><th className="th">Role</th><th className="th">Status</th><th className="th">Joined</th><th className="th">Last seen</th><th className="th" /></tr></thead>
          <tbody className="divide-y divide-line">{data.users.map((u) => (
            <tr key={u.id} className="hover:bg-mist/50"><td className="td"><button className="text-left" onClick={() => open(u)}><div className="font-semibold text-navy">{u.full_name || '(no name)'}</div><div className="text-xs text-ink-faint">{u.email}</div></button></td>
              <td className="td capitalize text-ink-soft">{u.role.replace('_', ' ')}</td>
              <td className="td"><span className={`chip ${u.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>{u.status}</span></td>
              <td className="td text-ink-soft whitespace-nowrap">{formatDate(u.created_at)}</td><td className="td text-ink-soft whitespace-nowrap">{u.last_seen_at ? timeAgo(u.last_seen_at) : 'Never'}</td>
              <td className="td text-right whitespace-nowrap">{canTouch(u) && (u.status === 'active'
                ? <button className="btn-ghost btn-sm !text-red-600" onClick={() => setConfirm({ u, suspend: true })}><Ban size={14} />Suspend</button>
                : <button className="btn-ghost btn-sm" onClick={() => act(() => post(`/admin/users/${u.id}/reactivate`), 'Account reactivated')}><RotateCcw size={14} />Reactivate</button>)}</td></tr>))}</tbody></table></div>}
      {data && data.total > data.page_size && <div className="flex items-center justify-between text-sm"><span className="text-ink-soft">{data.total} users</span><div className="flex gap-2"><button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className="btn-ghost btn-sm" disabled={page * data.page_size >= data.total} onClick={() => setPage(page + 1)}>Next</button></div></div>}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.full_name || detail?.email || ''}>
        {detail && <div className="space-y-4 text-sm">
          <dl className="grid grid-cols-3 gap-y-2.5">{[['Email', detail.email], ['Mobile', detail.mobile || '-'], ['Email verified', detail.email_verified ? 'Yes' : 'No'], ['Role', detail.role.replace('_', ' ')], ['Status', detail.status], ['Joined', formatDate(detail.created_at)], ['Last sign-in', formatDateTime(detail.last_sign_in_at)], ['Documents', detail.document_count], ['Folders', detail.folder_count], ['Storage', `${formatBytes(detail.storage_used)} of ${formatBytes(detail.storage_quota_bytes)}`]].map(([k, v]) => <><dt className="text-ink-soft font-semibold">{k}</dt><dd className="col-span-2 break-words capitalize-first">{v}</dd></>)}</dl>
          <p className="text-xs bg-sky-50 border border-sky-100 text-navy rounded-xl px-3 py-2.5 flex gap-2"><ShieldCheck size={15} className="shrink-0 mt-0.5" />Document titles, files and contents are not available to administrators.</p>
          {isSuperAdmin && detail.id !== profile.id && <div><label className="label">Administrative role</label><select className="input" value={detail.role} onChange={(e) => act(() => patch(`/admin/users/${detail.id}/role`, { role: e.target.value }), 'Role updated')}><option value="user">User</option><option value="admin">Admin</option><option value="super_admin">Super admin</option></select></div>}
          <div><h3 className="font-bold text-navy mb-2">Recent account activity</h3>{detail.recent_activity.length === 0 ? <p className="text-ink-soft">None recorded.</p> : <ul className="divide-y divide-line">{detail.recent_activity.map((a) => <li key={a.id} className="flex justify-between py-1.5"><span>{EVENT_LABEL[a.action] || a.action.replace(/_/g, ' ')}</span><span className="text-xs text-ink-faint">{timeAgo(a.created_at)}</span></li>)}</ul>}</div>
        </div>}
      </Modal>
      <ConfirmationModal open={Boolean(confirm)} title="Suspend account" message={`${confirm?.u.email} will be signed out and blocked from signing in. Their documents stay stored and untouched.`} confirmLabel="Suspend" onClose={() => setConfirm(null)} onConfirm={() => act(() => post(`/admin/users/${confirm.u.id}/suspend`), 'Account suspended')} />
    </div>
  );
}
