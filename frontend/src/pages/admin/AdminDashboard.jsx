import { Link } from 'react-router-dom';
import { Users, UserCheck, UserX, Files, HardDrive, UserPlus, Activity, Flag, ShieldAlert } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from 'recharts';
import PageHeader from '../../components/PageHeader.jsx';
import StatCard from '../../components/StatCard.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import { Skeleton } from '../../components/LoadingSkeleton.jsx';
import { get } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { formatBytes, formatDate, timeAgo } from '../../utils/format.js';

export const EVENT_LABEL = { login_failed: 'Failed sign-in', login_success: 'Sign-in', password_changed: 'Password changed', admin_access_denied: 'Admin access denied', account_suspended: 'Account suspended', account_reactivated: 'Account reactivated', share_password_failed: 'Wrong link password', role_changed: 'Role changed', share_link_created: 'Link created', share_link_revoked: 'Link revoked', family_share: 'Family share', family_revoke: 'Family revoke', family_download: 'Family download', signout_all: 'Signed out everywhere', signout_others: 'Signed out other devices', abuse_report_filed: 'Abuse report', abuse_report_updated: 'Report updated' };
const day = (d) => d.slice(5);

export default function AdminDashboard() {
  const { data: d, loading, error, reload } = useAsync(() => get('/admin/overview'), []);
  return (
    <div className="space-y-6">
      <PageHeader icon={Activity} title="Administration" subtitle="Account and system overview. Private documents are never shown here." />
      {error ? <ErrorState message={error} onRetry={reload} /> : (<>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          <StatCard loading={loading} icon={Users} label="Registered users" value={d?.total_users} to="/admin/users" />
          <StatCard loading={loading} icon={UserCheck} label="Active users (30 days)" value={d?.active_users} tone="bg-emerald-50 text-emerald-600" />
          <StatCard loading={loading} icon={UserX} label="Suspended" value={d?.suspended_users} tone="bg-red-50 text-red-500" to="/admin/users?status=suspended" />
          <StatCard loading={loading} icon={UserPlus} label="New (7 / 30 days)" value={d && `${d.new_7d} / ${d.new_30d}`} tone="bg-indigo-50 text-indigo-600" />
          <StatCard loading={loading} icon={Files} label="Total documents" value={d?.total_documents} tone="bg-amber-50 text-amber-600" />
          <StatCard loading={loading} icon={HardDrive} label="Storage consumed" value={d && formatBytes(d.total_storage)} hint={d && `${((d.total_storage / d.project_quota_bytes) * 100).toFixed(1)}% of ${formatBytes(d.project_quota_bytes)}`} to="/admin/storage" tone="bg-navy text-white" />
          <StatCard loading={loading} icon={Flag} label="Open abuse reports" value={d?.open_reports} to="/admin/reports" tone="bg-orange-50 text-orange-600" />
          <StatCard loading={loading} icon={Activity} label="Application health" value="Check" hint="Live status" to="/admin/system-health" tone="bg-teal-50 text-teal-600" />
        </div>
        <div className="grid lg:grid-cols-2 gap-5">
          <section className="card p-5"><h2 className="font-bold text-navy mb-4">User growth (last 30 days)</h2>{loading ? <Skeleton className="h-56" /> : <div className="h-56"><ResponsiveContainer><AreaChart data={d.growth.map((g) => ({ ...g, label: day(g.day) }))}><defs><linearGradient id="ug" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2F80ED" stopOpacity={0.35} /><stop offset="1" stopColor="#2F80ED" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#E1E8F4" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={28} /><Tooltip /><Area type="monotone" dataKey="users" name="New users" stroke="#2F80ED" strokeWidth={2.5} fill="url(#ug)" /></AreaChart></ResponsiveContainer></div>}</section>
          <section className="card p-5"><h2 className="font-bold text-navy mb-4">Storage added per day</h2>{loading ? <Skeleton className="h-56" /> : <div className="h-56"><ResponsiveContainer><BarChart data={d.uploads.map((g) => ({ ...g, label: day(g.day), bytes: Number(g.bytes) }))}><CartesianGrid stroke="#E1E8F4" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} axisLine={false} tickLine={false} /><YAxis tickFormatter={(v) => formatBytes(v)} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={56} /><Tooltip formatter={(v) => formatBytes(v)} /><Bar dataKey="bytes" name="Uploaded" fill="#123B75" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>}</section>
        </div>
        <div className="grid lg:grid-cols-2 gap-5">
          <section className="card p-5"><div className="flex justify-between mb-3"><h2 className="font-bold text-navy">Recent registrations</h2><Link to="/admin/users" className="text-xs font-semibold text-sky">All users</Link></div>
            {loading ? <Skeleton className="h-40" /> : d.recent_registrations.length === 0 ? <p className="text-sm text-ink-soft py-6 text-center">No users yet.</p> : <ul className="divide-y divide-line">{d.recent_registrations.map((u) => <li key={u.id} className="flex justify-between gap-3 py-2.5 text-sm"><div className="min-w-0"><div className="font-semibold truncate">{u.full_name || u.email}</div><div className="text-xs text-ink-faint truncate">{u.email}</div></div><span className="text-xs text-ink-faint whitespace-nowrap">{formatDate(u.created_at)}</span></li>)}</ul>}</section>
          <section className="card p-5"><div className="flex justify-between mb-3"><h2 className="font-bold text-navy flex items-center gap-2"><ShieldAlert size={17} className="text-sky" />Recent security events</h2><Link to="/admin/security" className="text-xs font-semibold text-sky">All events</Link></div>
            {loading ? <Skeleton className="h-40" /> : d.recent_events.length === 0 ? <p className="text-sm text-ink-soft py-6 text-center">No notable security events yet.</p> : <ul className="divide-y divide-line">{d.recent_events.map((e) => <li key={e.id} className="flex justify-between gap-3 py-2.5 text-sm"><span className="font-semibold">{EVENT_LABEL[e.action] || e.action}<span className="block text-xs text-ink-faint font-normal">{e.metadata?.email || e.ip || ''}</span></span><span className="text-xs text-ink-faint whitespace-nowrap">{timeAgo(e.created_at)}</span></li>)}</ul>}</section>
        </div></>)}
    </div>
  );
}
