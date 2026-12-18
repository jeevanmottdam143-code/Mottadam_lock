import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Files, HardDrive, Building2, Contact, GraduationCap, Landmark, UploadCloud, Star, CalendarClock, ChevronRight } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import StatCard from '../components/StatCard.jsx';
import DocumentCard from '../components/DocumentCard.jsx';
import DocumentPreview from '../components/DocumentPreview.jsx';
import StorageProgress, { StorageWarning } from '../components/StorageProgress.jsx';
import UploadModal from '../components/UploadModal.jsx';
import ErrorState from '../components/ErrorState.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { Skeleton } from '../components/LoadingSkeleton.jsx';
import { InstallButton } from '../components/Banners.jsx';
import { get } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { formatBytes } from '../utils/format.js';
import { GROUPS, GROUP_COLORS } from '../utils/constants.js';

function Section({ title, icon: Icon, to, children, empty }) {
  const { t } = useLang();
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between mb-4"><h2 className="font-bold text-navy flex items-center gap-2">{Icon && <Icon size={18} className="text-sky" />}{title}</h2>{to && <Link to={to} className="text-xs font-semibold text-sky flex items-center">{t('view_all')}<ChevronRight size={14} /></Link>}</div>
      {children || <p className="text-sm text-ink-soft py-6 text-center">{empty}</p>}
    </section>
  );
}

export default function Dashboard() {
  const { t } = useLang();
  const { profile } = useAuth();
  const nav = useNavigate();
  const { data, loading, error, reload } = useAsync(() => get('/dashboard'), []);
  const [preview, setPreview] = useState(null);
  const [upload, setUpload] = useState(false);
  const first = (profile?.full_name || profile?.email || '').split(/[ @]/)[0];
  const g = data?.by_group || {};
  const list = (arr, empty) => (arr?.length ? <div className="grid sm:grid-cols-2 gap-3">{arr.map((d) => <DocumentCard key={d.id} doc={d} onOpen={(doc) => nav(`/documents/${doc.id}`)} compact />)}</div> : <p className="text-sm text-ink-soft py-6 text-center">{empty}</p>);
  const pie = data ? Object.entries(data.storage.by_group).filter(([, v]) => Number(v) > 0).map(([k, v]) => ({ key: k, name: t(`group_${k}`), value: Number(v) })) : [];

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-navy via-navy-700 to-sky text-white p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5 relative overflow-hidden">
        <div className="relative z-10"><p className="text-sky-100 text-sm font-semibold">{t('welcome')}</p><h1 className="text-2xl sm:text-3xl font-extrabold mt-1">{first || '…'}</h1><p className="text-sky-100/90 text-sm mt-2 max-w-md">{t('tagline')}</p></div>
        <div className="relative z-10 flex gap-3 w-full sm:w-auto"><button className="btn bg-white text-navy hover:bg-sky-50 flex-1 sm:flex-none" onClick={() => setUpload(true)}><UploadCloud size={17} />{t('quick_upload')}</button><div className="hidden sm:block w-40"><InstallButton light /></div></div>
        <div className="absolute -right-10 -bottom-16 w-64 h-64 rounded-full bg-white/5" /><div className="absolute right-24 -top-12 w-40 h-40 rounded-full bg-cyanx/10" />
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : (<>
        {data && <StorageWarning level={data.storage.warning_level} />}
        <div className="grid grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          <StatCard loading={loading} icon={Files} label={t('total_documents')} value={data?.totals.documents} hint={`${data?.totals.folders ?? 0} folders`} to="/documents" />
          <StatCard loading={loading} icon={Building2} label={t('nav_property')} value={g.property || 0} to="/documents/property" tone="bg-sky-50 text-sky" />
          <StatCard loading={loading} icon={Contact} label={t('nav_identity')} value={g.identity || 0} to="/documents/identity" tone="bg-indigo-50 text-indigo-600" />
          <StatCard loading={loading} icon={GraduationCap} label="Educational certificates" value={g.education || 0} to="/documents/education" tone="bg-amber-50 text-amber-600" />
          <StatCard loading={loading} icon={Landmark} label={t('nav_government')} value={g.government || 0} to="/documents/government" tone="bg-teal-50 text-teal-600" />
          <StatCard loading={loading} icon={HardDrive} label={t('storage_used')} value={data && formatBytes(data.storage.used)} hint={data && `${data.storage.percent}% of ${formatBytes(data.storage.quota)}`} to="/storage" tone="bg-navy text-white" />
        </div>

        <div className="grid xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 space-y-5">
            <Section title={t('recent_uploads')} icon={UploadCloud} to="/documents">{loading ? <Skeleton className="h-40" /> : list(data.recent, 'Nothing uploaded yet. Use Quick upload to add your first document.')}</Section>
            <Section title={t('expiring_soon')} icon={CalendarClock} to="/documents?expiring=1">{loading ? <Skeleton className="h-28" /> : list(data.expiring, 'No documents expire in the next 30 days. Add expiry dates to get reminders.')}</Section>
            <Section title={t('favourites')} icon={Star} to="/favourites">{loading ? <Skeleton className="h-28" /> : list(data.favourites, 'Pin documents you use often from the ⋮ menu.')}</Section>
          </div>
          <div className="space-y-5">
            <section className="card p-5">
              <h2 className="font-bold text-navy mb-4">{t('storage_usage')}</h2>
              {loading ? <Skeleton className="h-48" /> : (<>
                {pie.length > 0 ? <div className="h-44 relative"><ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" innerRadius={52} outerRadius={76} paddingAngle={2} stroke="none">{pie.map((p) => <Cell key={p.key} fill={GROUP_COLORS[p.key]} />)}</Pie><Tooltip formatter={(v) => formatBytes(v)} /></PieChart></ResponsiveContainer><div className="absolute inset-0 grid place-items-center pointer-events-none text-center"><div><div className="text-xl font-extrabold text-navy">{data.storage.percent}%</div><div className="text-[11px] text-ink-faint">used</div></div></div></div> : <p className="text-sm text-ink-soft py-8 text-center">Storage chart appears after your first upload.</p>}
                <StorageProgress used={data.storage.used} quota={data.storage.quota} percent={data.storage.percent} />
              </>)}
            </section>
            <section className="card p-5">
              <h2 className="font-bold text-navy mb-4">{t('category_overview')}</h2>
              {loading ? <Skeleton className="h-40" /> : <ul className="space-y-1.5">{GROUPS.map((x) => (
                <li key={x.key}><Link to={x.path} className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-mist"><span className={`w-9 h-9 rounded-xl grid place-items-center ${x.tone}`}><x.icon size={17} /></span><span className="flex-1 text-sm font-semibold">{t(`nav_${x.key}`)}</span><b className="text-navy text-sm">{g[x.key] || 0}</b></Link></li>))}</ul>}
            </section>
          </div>
        </div>
      </>)}
      <UploadModal open={upload} onClose={() => setUpload(false)} onDone={() => reload(true)} />
      <DocumentPreview doc={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
