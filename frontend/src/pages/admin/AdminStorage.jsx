import { Database } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import PageHeader from '../../components/PageHeader.jsx';
import StorageProgress, { StorageWarning } from '../../components/StorageProgress.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import { Skeleton } from '../../components/LoadingSkeleton.jsx';
import { get } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useLang } from '../../context/LangContext.jsx';
import { formatBytes } from '../../utils/format.js';
import { GROUP_COLORS } from '../../utils/constants.js';

export default function AdminStorage() {
  const { t } = useLang();
  const { data, loading, error, reload } = useAsync(() => get('/admin/storage'), []);
  const pct = data ? (data.total_used / data.project_quota) * 100 : 0;
  const level = pct >= 100 ? 100 : pct >= 90 ? 90 : pct >= 80 ? 80 : pct >= 70 ? 70 : 0;
  const pie = data ? Object.entries(data.by_group).map(([k, v]) => ({ key: k, name: t(`group_${k}`), value: Number(v) })) : [];
  return (
    <div className="space-y-5">
      <PageHeader icon={Database} title="Storage analytics" subtitle="Platform-wide consumption against the project quota" />
      {error ? <ErrorState message={error} onRetry={reload} /> : (<>
        {data && <StorageWarning level={level} />}
        <section className="card p-5">{loading ? <Skeleton className="h-20" /> : <><div className="text-3xl font-extrabold text-navy">{formatBytes(data.total_used)}<span className="text-sm text-ink-soft font-semibold"> of {formatBytes(data.project_quota)}</span></div><div className="mt-3"><StorageProgress used={data.total_used} quota={data.project_quota} compact /></div><p className="text-xs text-ink-faint mt-2">Quota comes from STORAGE_TOTAL_BYTES in the API settings. Set it to your Supabase plan’s storage.</p></>}</section>
        <div className="grid lg:grid-cols-2 gap-5">
          <section className="card p-5"><h2 className="font-bold text-navy mb-3">By category group</h2>{loading ? <Skeleton className="h-60" /> : pie.length === 0 ? <p className="text-sm text-ink-soft py-10 text-center">No files stored yet.</p> : <div className="h-60"><ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} stroke="none">{pie.map((p) => <Cell key={p.key} fill={GROUP_COLORS[p.key] || '#94A3B8'} />)}</Pie><Tooltip formatter={(v) => formatBytes(v)} /></PieChart></ResponsiveContainer></div>}</section>
          <section className="card p-5"><h2 className="font-bold text-navy mb-3">Uploads, last 30 days</h2>{loading ? <Skeleton className="h-60" /> : <div className="h-60"><ResponsiveContainer><BarChart data={data.uploads.map((u) => ({ ...u, label: u.day.slice(5), bytes: Number(u.bytes) }))}><CartesianGrid stroke="#E1E8F4" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} axisLine={false} tickLine={false} /><YAxis tickFormatter={formatBytes} tick={{ fontSize: 11 }} width={56} axisLine={false} tickLine={false} /><Tooltip formatter={(v) => formatBytes(v)} /><Bar dataKey="bytes" fill="#2F80ED" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>}</section>
        </div>
        <section className="card p-5"><h2 className="font-bold text-navy mb-3">Top users by storage</h2>{loading ? <Skeleton className="h-40" /> : <table className="w-full"><thead><tr><th className="th">User</th><th className="th">Files</th><th className="th">Used</th><th className="th w-48">Of quota</th></tr></thead><tbody className="divide-y divide-line">{data.top_users.map((u) => <tr key={u.id}><td className="td"><div className="font-semibold">{u.name || u.email}</div><div className="text-xs text-ink-faint">{u.email}</div></td><td className="td">{u.files}</td><td className="td font-semibold">{formatBytes(u.used)}</td><td className="td"><StorageProgress used={u.used} quota={u.quota} compact /></td></tr>)}</tbody></table>}</section></>)}
    </div>
  );
}
