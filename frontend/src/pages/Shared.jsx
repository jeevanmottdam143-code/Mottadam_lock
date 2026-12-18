import { useState } from 'react';
import { Share2, Link2, Users, Eye, Download, Ban, History, Lock } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import DocumentPreview from '../components/DocumentPreview.jsx';
import { FileBadge } from '../components/DocParts.jsx';
import { get, del, fetchFileUrl, triggerDownload, errMsg } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatBytes, formatDateTime } from '../utils/format.js';

const STATUS = { active: 'bg-emerald-50 text-emerald-700', expired: 'bg-slate-100 text-slate-600', revoked: 'bg-red-50 text-red-600', 'used up': 'bg-amber-50 text-amber-700' };

export default function Shared() {
  const { t } = useLang();
  const toast = useToast();
  const [tab, setTab] = useState('me');
  const withMe = useAsync(() => get('/family/shared-with-me'), []);
  const links = useAsync(() => get('/shares'), []);
  const [preview, setPreview] = useState(null);
  const [events, setEvents] = useState(null);
  const [revoke, setRevoke] = useState(null);

  const showEvents = async (l) => { try { setEvents({ link: l, rows: await get(`/shares/${l.id}/events`) }); } catch (e) { toast.error(errMsg(e)); } };
  const dl = async (s) => { try { const { url, file_name } = await fetchFileUrl(`/family/shared/${s.id}/url`, true); triggerDownload(url, file_name); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div className="space-y-5 max-w-5xl">
      <PageHeader icon={Share2} title={t('nav_shared')} subtitle="Documents shared with you, and links you created" />
      <div className="flex gap-1 p-1 bg-white border border-line rounded-xl w-fit">{[['me', Users, 'Shared with me'], ['links', Link2, 'My secure links']].map(([k, Icon, l]) => <button key={k} onClick={() => setTab(k)} className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold ${tab === k ? 'bg-navy text-white' : 'text-ink-soft'}`}><Icon size={15} />{l}</button>)}</div>

      {tab === 'me' && (withMe.loading ? <LoadingSkeleton variant="rows" count={3} /> : withMe.error ? <ErrorState message={withMe.error} onRetry={withMe.reload} />
        : withMe.data.length === 0 ? <div className="card"><EmptyState icon={Users} title="Nothing shared with you" hint="When a family member shares a document, it appears here." /></div>
        : <div className="card divide-y divide-line">{withMe.data.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-3 p-4"><FileBadge ext={s.document.file_ext} size={40} /><div className="flex-1 min-w-0"><div className="font-bold text-navy text-sm truncate">{s.document.title}</div><div className="text-xs text-ink-soft">From {s.owner_name || 'a family member'} · {formatBytes(s.document.size_bytes)} · {t(`perm_${s.permission}`)}</div></div>
            <button className="btn-ghost btn-sm" onClick={() => setPreview({ ...s.document, urlPath: `/family/shared/${s.id}/url` })}><Eye size={14} />{t('preview')}</button>
            {s.permission === 'download' && <button className="btn-primary btn-sm" onClick={() => dl(s)}><Download size={14} />{t('download')}</button>}</div>))}</div>)}

      {tab === 'links' && (links.loading ? <LoadingSkeleton variant="rows" count={3} /> : links.error ? <ErrorState message={links.error} onRetry={links.reload} />
        : links.data.length === 0 ? <div className="card"><EmptyState icon={Link2} title="No secure links" hint="Open a document, choose Share → Secure link. Links expire automatically and can be revoked." /></div>
        : <div className="card divide-y divide-line">{links.data.map((l) => (
          <div key={l.id} className="flex flex-wrap items-center gap-3 p-4"><FileBadge ext={l.document?.file_ext} size={40} /><div className="flex-1 min-w-0"><div className="font-bold text-navy text-sm truncate">{l.document?.title}</div>
            <div className="text-xs text-ink-soft flex flex-wrap gap-x-3 gap-y-1 mt-0.5"><span>Expires {formatDateTime(l.expires_at)}</span><span>{l.view_count}{l.max_views ? `/${l.max_views}` : ''} views</span>{l.has_password && <span className="flex items-center gap-1"><Lock size={11} />Password</span>}</div></div>
            <span className={`chip capitalize ${STATUS[l.status]}`}>{l.status}</span>
            <button className="btn-ghost btn-sm" onClick={() => showEvents(l)}><History size={14} />Access log</button>
            {l.status === 'active' && <button className="btn-ghost btn-sm !text-red-600" onClick={() => setRevoke(l)}><Ban size={14} />{t('revoke')}</button>}</div>))}</div>)}

      <DocumentPreview doc={preview} urlPath={preview?.urlPath} onClose={() => setPreview(null)} />
      <Modal open={Boolean(events)} onClose={() => setEvents(null)} title="Access log" wide>
        {events?.rows.length === 0 ? <p className="text-sm text-ink-soft">This link has not been opened yet.</p> : <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className="th">When</th><th className="th">Event</th><th className="th">IP address</th></tr></thead><tbody className="divide-y divide-line">{events?.rows.map((r) => <tr key={r.id}><td className="td whitespace-nowrap">{formatDateTime(r.created_at)}</td><td className="td capitalize">{r.event.replace('_', ' ')}</td><td className="td text-ink-soft">{r.ip || '-'}</td></tr>)}</tbody></table></div>}
      </Modal>
      <ConfirmationModal open={Boolean(revoke)} title="Revoke link" message="Anyone holding this link will immediately lose access." confirmLabel={t('revoke')} onClose={() => setRevoke(null)} onConfirm={async () => { try { await del(`/shares/${revoke.id}`); toast.success('Link revoked'); links.reload(true); } catch (e) { toast.error(errMsg(e)); } }} />
    </div>
  );
}
