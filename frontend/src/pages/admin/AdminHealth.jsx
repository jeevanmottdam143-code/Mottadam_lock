import { useEffect } from 'react';
import { Activity, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import { Skeleton } from '../../components/LoadingSkeleton.jsx';
import { get } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { formatDateTime } from '../../utils/format.js';

const uptime = (s) => { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return [d && `${d}d`, h && `${h}h`, `${m}m`].filter(Boolean).join(' '); };

function Row({ name, ok, ms, note }) {
  return <div className="flex items-center gap-3 px-5 py-4">{ok ? <CheckCircle2 className="text-emerald-500 shrink-0" /> : <XCircle className="text-red-500 shrink-0" />}<div className="flex-1 min-w-0"><div className="font-bold text-navy text-sm">{name}</div><div className={`text-xs ${ok ? 'text-ink-soft' : 'text-red-600'} break-words`}>{note}</div></div>{ms != null && <span className="text-xs text-ink-faint">{ms} ms</span>}<span className={`chip ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>{ok ? 'Operational' : 'Problem'}</span></div>;
}

export default function AdminHealth() {
  const { data: h, loading, error, reload } = useAsync(() => get('/admin/health'), []);
  useEffect(() => { const id = setInterval(() => reload(true), 30000); return () => clearInterval(id); }, [reload]);
  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader icon={Activity} title="System health" subtitle="Live checks run by the API when you open this page (refreshes every 30 s)" actions={<button className="btn-ghost btn-sm" onClick={() => reload(true)}><RefreshCw size={14} />Check now</button>} />
      {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <Skeleton className="h-96" /> : (<>
        <div className="card divide-y divide-line">
          <Row name="Backend API" ok note={`Node ${h.backend.node} · ${h.backend.environment}`} />
          <Row name="Database (Supabase PostgreSQL)" ok={h.database.ok} ms={h.database.ms} note={h.database.ok ? 'Query succeeded' : h.database.error} />
          <Row name="File storage (private bucket)" ok={h.storage.ok} ms={h.storage.ms} note={h.storage.ok ? h.storage.detail : h.storage.error} />
          <Row name="Authentication service" ok={h.auth.ok} ms={h.auth.ms} note={h.auth.ok ? 'Auth admin API reachable' : h.auth.error} />
          <Row name={`Frontend (${h.frontend.url})`} ok={h.frontend.ok} ms={h.frontend.ms} note={h.frontend.ok ? h.frontend.detail : h.frontend.error} />
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="card p-5"><div className="text-xs font-semibold text-ink-soft">API uptime</div><div className="text-2xl font-extrabold text-navy">{uptime(h.backend.uptime_seconds)}</div><div className="text-[11px] text-ink-faint">since last restart</div></div>
          <div className="card p-5"><div className="text-xs font-semibold text-ink-soft">Last successful check</div><div className="text-sm font-bold text-navy mt-1">{formatDateTime(h.checked_at)}</div></div>
          <div className="card p-5"><div className="text-xs font-semibold text-ink-soft">E-mail delivery</div><div className={`text-sm font-bold mt-1 ${h.backend.email_configured ? 'text-emerald-600' : 'text-amber-600'}`}>{h.backend.email_configured ? 'SMTP configured' : 'Not configured (in-app only)'}</div></div>
        </div>
        <section className="card p-5"><h2 className="font-bold text-navy mb-3">API errors since restart: {h.api_errors.count_since_restart}</h2>{h.api_errors.recent.length === 0 ? <p className="text-sm text-ink-soft">No server errors recorded.</p> : <ul className="divide-y divide-line text-sm">{h.api_errors.recent.map((e, i) => <li key={i} className="py-2.5"><div className="font-mono text-xs text-red-600">{e.method} {e.path}</div><div className="text-ink-soft">{e.message}</div><div className="text-[11px] text-ink-faint">{formatDateTime(e.at)}</div></li>)}</ul>}</section></>)}
    </div>
  );
}
