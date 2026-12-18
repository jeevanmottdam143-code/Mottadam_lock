import { useState } from 'react';
import { ShieldCheck, LogIn, ShieldX, KeyRound, Link2, Ban } from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import StatCard from '../../components/StatCard.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingSkeleton from '../../components/LoadingSkeleton.jsx';
import { get } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { formatDateTime } from '../../utils/format.js';
import { EVENT_LABEL } from './AdminDashboard.jsx';

const FILTERS = [['all', 'All events'], ['login', 'Login activity'], ['failed', 'Failed logins'], ['password', 'Password changes'], ['sharing', 'Sharing activity'], ['suspicious', 'Suspicious'], ['admin', 'Admin actions']];

export default function AdminSecurity() {
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsync(() => get('/admin/security', { filter, page }), [filter, page]);
  const s = data?.summary;
  return (
    <div className="space-y-5">
      <PageHeader icon={ShieldCheck} title="Security and audit" subtitle="Investigate events without seeing document contents" />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <StatCard loading={loading} icon={LogIn} label="Sign-ins (24h)" value={s?.successful_logins_24h} tone="bg-emerald-50 text-emerald-600" />
        <StatCard loading={loading} icon={ShieldX} label="Failed logins (24h)" value={s?.failed_logins_24h} tone="bg-red-50 text-red-500" />
        <StatCard loading={loading} icon={KeyRound} label="Password changes (24h)" value={s?.password_changes_24h} tone="bg-indigo-50 text-indigo-600" />
        <StatCard loading={loading} icon={Link2} label="Bad link passwords (24h)" value={s?.failed_link_passwords_24h} tone="bg-amber-50 text-amber-600" />
        <StatCard loading={loading} icon={Ban} label="Denied admin access (24h)" value={s?.denied_admin_attempts_24h} tone="bg-orange-50 text-orange-600" />
      </div>
      <div className="flex gap-1.5 overflow-x-auto pb-1">{FILTERS.map(([k, l]) => <button key={k} onClick={() => { setFilter(k); setPage(1); }} className={`chip !px-3.5 !py-1.5 !text-xs whitespace-nowrap ${filter === k ? 'bg-navy text-white' : 'bg-white border border-line text-ink-soft'}`}>{l}</button>)}</div>
      {loading ? <LoadingSkeleton variant="rows" /> : error ? <ErrorState message={error} onRetry={reload} /> : data.logs.length === 0 ? <div className="card"><EmptyState icon={ShieldCheck} title="No events recorded" hint="Events appear as people sign in, share documents and change settings." /></div>
        : <div className="card overflow-x-auto"><table className="w-full min-w-[760px]"><thead className="bg-mist/60 border-b border-line"><tr><th className="th">Time</th><th className="th">Event</th><th className="th">Account</th><th className="th">IP address</th><th className="th">Device</th></tr></thead>
          <tbody className="divide-y divide-line">{data.logs.map((l) => <tr key={l.id}><td className="td whitespace-nowrap text-ink-soft">{formatDateTime(l.created_at)}</td><td className="td font-semibold">{EVENT_LABEL[l.action] || l.action.replace(/_/g, ' ')}</td><td className="td text-ink-soft">{l.actor_email || '-'}</td><td className="td text-ink-soft">{l.ip || '-'}</td><td className="td text-ink-faint text-xs max-w-[220px] truncate" title={l.user_agent}>{l.user_agent || '-'}</td></tr>)}</tbody></table></div>}
      {data && data.total > data.page_size && <div className="flex justify-between items-center text-sm"><span className="text-ink-soft">{data.total} events</span><div className="flex gap-2"><button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><button className="btn-ghost btn-sm" disabled={page * data.page_size >= data.total} onClick={() => setPage(page + 1)}>Next</button></div></div>}
    </div>
  );
}
