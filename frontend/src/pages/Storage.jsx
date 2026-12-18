import { HardDrive, Files, Trash2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import StorageProgress, { StorageWarning } from '../components/StorageProgress.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { Skeleton } from '../components/LoadingSkeleton.jsx';
import { FileBadge } from '../components/DocParts.jsx';
import { Link } from 'react-router-dom';
import { get } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useLang } from '../context/LangContext.jsx';
import { formatBytes, formatDate } from '../utils/format.js';
import { GROUP_COLORS } from '../utils/constants.js';

function DocList({ title, docs }) {
  const { lang } = useLang();
  return (
    <section className="card p-5"><h2 className="font-bold text-navy mb-3">{title}</h2>
      {docs.length === 0 ? <p className="text-sm text-ink-soft py-6 text-center">No files yet.</p> : <ul className="divide-y divide-line">{docs.map((d) => (
        <li key={d.id}><Link to={`/documents/${d.id}`} className="flex items-center gap-3 py-2.5 hover:bg-mist/60 -mx-2 px-2 rounded-lg"><FileBadge ext={d.file_ext} size={36} />
          <div className="min-w-0 flex-1"><div className="text-sm font-semibold truncate">{d.title}</div><div className="text-[11px] text-ink-faint">{d.category?.name || 'No category'} · {formatDate(d.created_at, lang)}{d.deleted_at ? ' · in Trash' : ''}</div></div>
          <b className="text-sm text-navy whitespace-nowrap">{formatBytes(d.size_bytes)}</b></Link></li>))}</ul>}
    </section>
  );
}

export default function Storage() {
  const { t } = useLang();
  const { data, loading, error, reload } = useAsync(() => get('/storage'), []);
  const bars = data ? Object.entries(data.by_group).map(([k, v]) => ({ key: k, name: t(`group_${k}`), bytes: Number(v) })).sort((a, b) => b.bytes - a.bytes) : [];
  return (
    <div className="space-y-5">
      <PageHeader icon={HardDrive} title={t('nav_storage')} subtitle="Real usage from your private storage" />
      {error ? <ErrorState message={error} onRetry={reload} /> : (<>
        {data && <StorageWarning level={data.warning_level} />}
        <div className="card p-5">
          {loading ? <Skeleton className="h-16" /> : (<>
            <div className="flex flex-wrap items-end justify-between gap-2 mb-3"><div><div className="text-3xl font-extrabold text-navy">{formatBytes(data.used)}</div><div className="text-xs text-ink-soft">of {formatBytes(data.quota)} · {data.percent}% used</div></div><div className="text-sm text-ink-soft">{t('storage_available')}: <b className="text-navy">{formatBytes(data.remaining)}</b></div></div>
            <StorageProgress used={data.used} quota={data.quota} percent={data.percent} compact />
            <div className="flex gap-2 mt-3 text-[11px] text-ink-faint">{[70, 80, 90, 100].map((l) => <span key={l} className={`chip ${data.percent >= l ? 'bg-amber-50 text-amber-700' : 'bg-mist'}`}>{l}%</span>)}<span className="self-center">warning levels</span></div></>)}
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <StatCard loading={loading} icon={HardDrive} label={t('storage_total')} value={data && formatBytes(data.quota)} tone="bg-navy text-white" />
          <StatCard loading={loading} icon={Files} label={t('storage_files')} value={data?.total_files} />
          <StatCard loading={loading} icon={Trash2} label="Files in Trash" value={data?.trashed} hint="Still using storage" tone="bg-red-50 text-red-500" />
        </div>
        <section className="card p-5"><h2 className="font-bold text-navy mb-4">Category-wise usage</h2>
          {loading ? <Skeleton className="h-48" /> : bars.length === 0 ? <p className="text-sm text-ink-soft py-8 text-center">No files stored yet.</p> : (
            <div style={{ height: Math.max(180, bars.length * 46) }}><ResponsiveContainer><BarChart data={bars} layout="vertical" margin={{ left: 20, right: 30 }}><XAxis type="number" hide /><YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} /><Tooltip formatter={(v) => formatBytes(v)} cursor={{ fill: '#F4F7FC' }} /><Bar dataKey="bytes" radius={[0, 8, 8, 0]} barSize={20}>{bars.map((b) => <Cell key={b.key} fill={GROUP_COLORS[b.key] || '#94A3B8'} />)}</Bar></BarChart></ResponsiveContainer></div>)}
        </section>
        <div className="grid lg:grid-cols-2 gap-5">{loading ? <><Skeleton className="h-64" /><Skeleton className="h-64" /></> : <><DocList title={t('largest_documents')} docs={data.largest} /><DocList title={t('recent_uploads_list')} docs={data.recent} /></>}</div>
      </>)}
    </div>
  );
}
