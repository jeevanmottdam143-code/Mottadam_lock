import { useState } from 'react';
import { Flag } from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import LoadingSkeleton from '../../components/LoadingSkeleton.jsx';
import { get, patch, errMsg } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { timeAgo } from '../../utils/format.js';

const TONE = { open: 'bg-red-50 text-red-600', reviewing: 'bg-amber-50 text-amber-700', resolved: 'bg-emerald-50 text-emerald-700', dismissed: 'bg-slate-100 text-slate-600' };

export default function AdminReports() {
  const toast = useToast();
  const [status, setStatus] = useState('open');
  const { data, loading, error, reload } = useAsync(() => get('/admin/reports', { status: status || undefined }), [status]);
  const set = async (id, s) => { try { await patch(`/admin/reports/${id}`, { status: s }); toast.success('Report updated'); reload(true); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader icon={Flag} title="Abuse reports" subtitle="Reports from users and from recipients of secure links. Reported documents are not shown." />
      <div className="flex gap-1.5">{[['open', 'Open'], ['reviewing', 'Reviewing'], ['resolved', 'Resolved'], ['dismissed', 'Dismissed'], ['', 'All']].map(([k, l]) => <button key={k} onClick={() => setStatus(k)} className={`chip !px-3.5 !py-1.5 !text-xs ${status === k ? 'bg-navy text-white' : 'bg-white border border-line text-ink-soft'}`}>{l}</button>)}</div>
      {loading ? <LoadingSkeleton variant="rows" count={3} /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0 ? <div className="card"><EmptyState icon={Flag} title="No reports here" hint="Nothing needs your attention in this view." /></div>
        : <div className="card divide-y divide-line">{data.map((r) => (
          <div key={r.id} className="p-4 space-y-2.5"><div className="flex flex-wrap items-center gap-2 justify-between"><span className={`chip capitalize ${TONE[r.status]}`}>{r.status}</span><span className="text-xs text-ink-faint">{timeAgo(r.created_at)}</span></div>
            <p className="text-sm text-ink">{r.reason}</p>
            <div className="text-xs text-ink-soft flex flex-wrap gap-x-5"><span>Reporter: {r.reporter_email || (r.share_link_id ? 'link visitor' : 'anonymous')}</span><span>Account concerned: {r.target_email || '-'}</span>{r.share_link_id && <span>Via secure link</span>}</div>
            <div className="flex flex-wrap gap-2"><select className="input !w-auto !py-1.5 !text-xs" value={r.status} onChange={(e) => set(r.id, e.target.value)}>{['open', 'reviewing', 'resolved', 'dismissed'].map((s) => <option key={s} value={s}>{s}</option>)}</select>{r.target_user_id && <a className="btn-ghost btn-sm" href={`/admin/users?q=${encodeURIComponent(r.target_email || '')}`}>Open account</a>}</div></div>))}</div>}
    </div>
  );
}
