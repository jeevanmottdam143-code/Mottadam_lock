import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, Download, Star, Pencil, Share2, Trash2 } from 'lucide-react';
import { FileBadge, ExpiryChip } from '../components/DocParts.jsx';
import DocumentPreview from '../components/DocumentPreview.jsx';
import EditDocumentModal from '../components/EditDocumentModal.jsx';
import ShareModal from '../components/ShareModal.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { Skeleton } from '../components/LoadingSkeleton.jsx';
import { get, post, fetchFileUrl, triggerDownload, errMsg } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatBytes, formatDate, formatDateTime } from '../utils/format.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function DocumentDetails() {
  const { id } = useParams();
  const { t, lang } = useLang();
  const toast = useToast();
  const nav = useNavigate();
  const { data: d, loading, error, reload } = useAsync(() => get(`/documents/${id}`), [id]);
  const [preview, setPreview] = useState(false);
  const [edit, setEdit] = useState(false);
  const [share, setShare] = useState(false);

  if (loading) return <div className="max-w-3xl mx-auto space-y-4"><Skeleton className="h-24" /><Skeleton className="h-64" /></div>;
  if (error) return <div className="max-w-xl mx-auto"><ErrorState message={error} onRetry={reload} /><Link to="/documents" className="btn-ghost mt-4">{t('back')}</Link></div>;

  const rows = [[t('category'), d.category?.name], [t('folder'), d.folder?.name], [t('issue_date'), d.issue_date && formatDate(d.issue_date, lang)], [t('expiry_date'), d.expiry_date && formatDate(d.expiry_date, lang)],
    [t('issuing_authority'), d.issuing_authority], [t('reference_number'), d.reference_number], [t('institution'), d.institution], [t('academic_year'), d.academic_year], [t('qualification'), d.qualification], [t('course'), d.course],
    [t('format'), d.file_ext.toUpperCase()], [t('size'), formatBytes(d.size_bytes)], ['File name', d.file_name], [t('uploaded'), formatDateTime(d.created_at, lang)], [t('modified'), formatDateTime(d.updated_at, lang)]].filter(([, v]) => v);

  const act = (fn) => async () => { try { await fn(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button
  className="btn-ghost btn-sm"
  onClick={() => nav('/dashboard')}
>
  <ArrowLeft size={15} />
  {t('back')}
</button>
      <div className="card p-5 sm:p-6">
        <div className="flex items-start gap-4"><FileBadge ext={d.file_ext} size={56} />
          <div className="min-w-0 flex-1"><h1 className="text-xl font-extrabold text-navy break-words">{d.title}</h1><div className="flex flex-wrap gap-2 mt-2 items-center"><ExpiryChip date={d.expiry_date} />{d.deleted_at && <span className="chip bg-red-50 text-red-600">In Trash</span>}</div>{d.description && <p className="text-sm text-ink-soft mt-3 whitespace-pre-wrap">{d.description}</p>}</div></div>
        {!d.deleted_at && <div className="flex flex-wrap gap-2 mt-5">
          <button className="btn-primary" onClick={() => setPreview(true)}><Eye size={16} />{t('preview')}</button>
          <button className="btn-ghost" onClick={act(async () => { const { url, file_name } = await fetchFileUrl(`/documents/${d.id}/url`, true); triggerDownload(url, file_name); })}><Download size={16} />{t('download')}</button>
          <button className="btn-ghost" onClick={act(async () => { await post(`/documents/${d.id}/favourite`, { value: !d.is_favourite }); reload(true); })}><Star size={16} className={d.is_favourite ? 'fill-amber-400 text-amber-400' : ''} />{d.is_favourite ? t('unfavourite') : t('favourite')}</button>
          <button className="btn-ghost" onClick={() => setEdit(true)}><Pencil size={16} />{t('edit')}</button>
          <button className="btn-ghost" onClick={() => setShare(true)}><Share2 size={16} />{t('share')}</button>
          <button className="btn-ghost !text-red-600" onClick={act(async () => { await post(`/documents/${d.id}/trash`); toast.success('Moved to Trash'); nav('/documents'); })}><Trash2 size={16} />{t('move_to_trash')}</button>
        </div>}
      </div>
      <div className="card"><dl className="divide-y divide-line">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-3 gap-3 px-5 py-3 text-sm"><dt className="text-ink-soft font-semibold">{k}</dt><dd className="col-span-2 text-ink break-words">{v}</dd></div>)}</dl></div>
      <DocumentPreview doc={preview ? d : null} onClose={() => setPreview(false)} />
      <EditDocumentModal doc={edit ? d : null} onClose={() => setEdit(false)} onSaved={() => reload(true)} />
      <ShareModal doc={share ? d : null} onClose={() => setShare(false)} />
    </div>
  );
}
