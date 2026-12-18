import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, SlidersHorizontal, UploadCloud, Trash2, Star, Files, FileSearch } from 'lucide-react';
import SearchBar from './SearchBar.jsx';
import FilterPanel from './FilterPanel.jsx';
import DocumentCard from './DocumentCard.jsx';
import DocumentTable from './DocumentTable.jsx';
import DocumentPreview from './DocumentPreview.jsx';
import EditDocumentModal from './EditDocumentModal.jsx';
import ShareModal from './ShareModal.jsx';
import UploadModal from './UploadModal.jsx';
import ConfirmationModal from './ConfirmationModal.jsx';
import EmptyState from './EmptyState.jsx';
import ErrorState from './ErrorState.jsx';
import LoadingSkeleton from './LoadingSkeleton.jsx';
import { get, post, del, fetchFileUrl, triggerDownload, errMsg } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

/**
 * Reusable document browser. Props: group (category group key), folderId, fixed ({favourite:'1'}), allowTrash, orgBy (education grouping).
 */
export default function DocumentBrowser({ group, folderId, fixed = {}, allowTrash = false, organise = false, header, canUpload = true, emptyHint }) {
  const { t } = useLang();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const [view, setView] = useState('active');
  const [mode, setMode] = useState(() => localStorage.getItem('ml_view') || 'grid');
  const [filters, setFilters] = useState({ category_id: '', type: '', from: '', to: '' });
  const [sort, setSort] = useState('created_at:desc');
  const [showFilters, setShowFilters] = useState(false);
  const [orgBy, setOrgBy] = useState('');
  const [preview, setPreview] = useState(null);
  const [edit, setEdit] = useState(null);
  const [rename, setRename] = useState(null);
  const [shareDoc, setShareDoc] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [cats, setCats] = useState([]);

  useEffect(() => { localStorage.setItem('ml_view', mode); }, [mode]);
  useEffect(() => { get('/categories').then((c) => setCats(group ? c.filter((x) => x.group_key === group) : c)).catch(() => {}); }, [group]);
  useEffect(() => { setView('active'); }, [group, folderId]);

  const [sortKey, dir] = sort.split(':');
  const params = useMemo(() => ({ q, group, folder_id: folderId, view, sort: sortKey, dir, ...fixed, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) }), [q, group, folderId, view, sort, filters, JSON.stringify(fixed)]); // eslint-disable-line
  const { data, loading, error, reload } = useAsync(() => get('/documents', params), [params]);
  const docs = data?.documents || [];

  const run = async (fn, ok) => { try { await fn(); if (ok) toast.success(ok); reload(true); } catch (e) { toast.error(errMsg(e)); } };
  const onAction = (action, doc) => {
    switch (action) {
      case 'preview': return setPreview(doc);
      case 'download': return run(async () => { const { url, file_name } = await fetchFileUrl(`/documents/${doc.id}/url`, true); triggerDownload(url, file_name); });
      case 'favourite': return run(() => post(`/documents/${doc.id}/favourite`, { value: !doc.is_favourite }));
      case 'rename': return setRename(doc);
      case 'edit': return setEdit(doc);
      case 'share': return setShareDoc(doc);
      case 'trash': return run(() => post(`/documents/${doc.id}/trash`), 'Moved to Trash. Any share links for it were revoked.');
      case 'restore': return run(() => post(`/documents/${doc.id}/restore`), 'Restored');
      case 'destroy': return setConfirm(doc);
      default: return undefined;
    }
  };

  const sections = useMemo(() => {
    if (!organise || !orgBy) return null;
    const m = {};
    docs.forEach((d) => { const k = d[orgBy] || 'Not specified'; (m[k] = m[k] || []).push(d); });
    return Object.entries(m).sort(([a], [b]) => a.localeCompare(b));
  }, [docs, orgBy, organise]);

  const renderDocs = (list) => (mode === 'grid'
    ? <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">{list.map((d) => <DocumentCard key={d.id} doc={d} view={view} onAction={onAction} />)}</div>
    : <DocumentTable docs={list} view={view} onAction={onAction} />);

  return (
    <div className="space-y-4">
      {header}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center">
        <SearchBar className="flex-1" value={q} live onChange={(v) => setSp(v ? { q: v } : {})} />
        <div className="flex flex-wrap items-center gap-2">
          <select aria-label={t('sort_by')} className="input !w-auto !py-2" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="created_at:desc">{t('sort_date')} · {t('newest')}</option><option value="created_at:asc">{t('sort_date')} · {t('oldest')}</option>
            <option value="name:asc">{t('sort_name')} A–Z</option><option value="name:desc">{t('sort_name')} Z–A</option>
            <option value="size:desc">{t('sort_size')} ↓</option><option value="expiry:asc">{t('sort_expiry')}</option>
          </select>
          {organise && <select aria-label="Organise by" className="input !w-auto !py-2" value={orgBy} onChange={(e) => setOrgBy(e.target.value)}>
            <option value="">Organise by…</option><option value="institution">{t('institution')}</option><option value="academic_year">{t('academic_year')}</option><option value="qualification">{t('qualification')}</option><option value="course">{t('course')}</option></select>}
          <button className={`btn-ghost !py-2 ${showFilters ? '!border-sky !text-sky' : ''}`} onClick={() => setShowFilters((s) => !s)}><SlidersHorizontal size={16} />{t('filters')}</button>
          <div className="flex rounded-xl border border-line bg-white overflow-hidden">
            {[['grid', LayoutGrid, t('grid')], ['list', List, t('list')]].map(([k, Icon, l]) => <button key={k} aria-label={l} aria-pressed={mode === k} onClick={() => setMode(k)} className={`p-2.5 ${mode === k ? 'bg-navy text-white' : 'text-ink-soft hover:bg-mist'}`}><Icon size={16} /></button>)}
          </div>
          {canUpload && <button className="btn-primary" onClick={() => setUploadOpen(true)}><UploadCloud size={16} />{t('upload')}</button>}
        </div>
      </div>
      {showFilters && <FilterPanel filters={filters} setFilters={setFilters} categories={cats} />}
      {allowTrash && (
        <div className="flex gap-1 p-1 bg-white border border-line rounded-xl w-fit">
          {[['active', Files, t('all')], ['trash', Trash2, t('trash')]].map(([k, Icon, l]) => <button key={k} onClick={() => setView(k)} className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-semibold ${view === k ? 'bg-navy text-white' : 'text-ink-soft'}`}><Icon size={15} />{l}</button>)}
        </div>)}
      {view === 'trash' && <p className="text-xs text-ink-soft">Documents in Trash still use storage until you delete them permanently.</p>}

      {loading ? <LoadingSkeleton variant={mode === 'grid' ? 'cards' : 'rows'} />
        : error ? <ErrorState message={error} onRetry={reload} />
        : docs.length === 0 ? <div className="card"><EmptyState icon={q || Object.values(filters).some(Boolean) ? FileSearch : view === 'trash' ? Trash2 : Star ? Files : Files} title={q ? `No results for “${q}”` : view === 'trash' ? 'Trash is empty' : t('no_documents')} hint={q ? 'Try a different spelling, a reference number, or clear the filters.' : view === 'trash' ? 'Deleted documents appear here until you remove them permanently.' : emptyHint || t('no_documents_hint')} action={view === 'active' && canUpload && !q ? <button className="btn-primary" onClick={() => setUploadOpen(true)}><UploadCloud size={16} />{t('nav_upload')}</button> : null} /></div>
        : sections ? <div className="space-y-6">{sections.map(([k, list]) => <section key={k}><h3 className="font-bold text-navy mb-3 text-sm">{k} <span className="text-ink-faint font-medium">({list.length})</span></h3>{renderDocs(list)}</section>)}</div>
        : renderDocs(docs)}
      {!loading && data && <p className="text-xs text-ink-faint">{data.total} document{data.total === 1 ? '' : 's'}</p>}

      <DocumentPreview doc={preview} onClose={() => setPreview(null)} />
      <EditDocumentModal doc={edit} onClose={() => setEdit(null)} onSaved={() => reload(true)} />
      <EditDocumentModal doc={rename} mode="rename" onClose={() => setRename(null)} onSaved={() => reload(true)} />
      <ShareModal doc={shareDoc} onClose={() => setShareDoc(null)} />
      <UploadModal open={uploadOpen} group={group} folderId={folderId} onClose={() => setUploadOpen(false)} onDone={() => reload(true)} />
      <ConfirmationModal open={Boolean(confirm)} title={t('delete_forever')} message={`“${confirm?.title}” and its file will be erased permanently. This cannot be undone.`} confirmLabel={t('delete_forever')} onClose={() => setConfirm(null)} onConfirm={() => run(() => del(`/documents/${confirm.id}`), 'Deleted permanently')} />
    </div>
  );
}
