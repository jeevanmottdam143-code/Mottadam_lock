import { useMemo, useState } from 'react';
import { Building2, Plus, MapPin, Hash, Pencil, Trash2 } from 'lucide-react';
import DocumentBrowser from '../components/DocumentBrowser.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import SearchBar from '../components/SearchBar.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { Skeleton } from '../components/LoadingSkeleton.jsx';
import { get, post, patch, del, errMsg } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const EMPTY = { name: '', survey_number: '', location: '', description: '' };

export default function Property() {
  const { t } = useLang();
  const toast = useToast();
  const { data: props, loading, error, reload } = useAsync(() => get('/folders', { kind: 'property' }), []);
  const [selected, setSelected] = useState(null); // property id | null = all property documents
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null); // {id?, ...}
  const [del_, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => (props || []).filter((p) => !q || [p.name, p.survey_number, p.location].some((v) => v?.toLowerCase().includes(q.toLowerCase()))), [props, q]);
  const current = props?.find((p) => p.id === selected);

  const save = async () => {
    setBusy(true);
    try {
      const body = { name: form.name, survey_number: form.survey_number, location: form.location, description: form.description, kind: 'property' };
      const res = form.id ? await patch(`/folders/${form.id}`, body) : await post('/folders', body);
      toast.success(form.id ? 'Property updated' : 'Property added'); setForm(null); setSelected(res.id); reload(true);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader icon={Building2} tone="bg-sky-50 text-sky" title={t('nav_property')} subtitle="Add properties, then attach bonds, deeds, tax receipts and surveys to each one."
        actions={<button className="btn-primary" onClick={() => setForm({ ...EMPTY })}><Plus size={16} />Add property</button>} />
      <div className="grid lg:grid-cols-[320px_1fr] gap-5 items-start">
        <aside className="card p-3 space-y-3 lg:sticky lg:top-24">
          <SearchBar value={q} live onChange={setQ} placeholder="Property name or survey no." />
          <button onClick={() => setSelected(null)} className={`w-full text-left rounded-xl px-3 py-2.5 text-sm font-semibold ${!selected ? 'bg-navy text-white' : 'hover:bg-mist'}`}>All property documents</button>
          {loading ? <div className="space-y-2"><Skeleton className="h-14" /><Skeleton className="h-14" /></div> : error ? <ErrorState message={error} onRetry={reload} />
            : list.length === 0 ? <p className="text-sm text-ink-soft px-2 py-4">{q ? 'No property matches your search.' : 'No properties yet. Add your first property to organise its documents.'}</p>
            : <ul className="space-y-1.5 max-h-[50vh] overflow-y-auto">{list.map((p) => (
              <li key={p.id}><button onClick={() => setSelected(p.id)} className={`w-full text-left rounded-xl px-3 py-2.5 border ${selected === p.id ? 'border-sky bg-sky-50' : 'border-transparent hover:bg-mist'}`}>
                <div className="flex justify-between gap-2"><span className="font-bold text-sm text-navy truncate">{p.name}</span><span className="chip bg-white border border-line text-ink-soft">{p.document_count}</span></div>
                <div className="text-[11px] text-ink-soft mt-1 flex flex-wrap gap-x-3">{p.survey_number && <span className="flex items-center gap-1"><Hash size={11} />{p.survey_number}</span>}{p.location && <span className="flex items-center gap-1 truncate"><MapPin size={11} />{p.location}</span>}</div>
              </button></li>))}</ul>}
        </aside>
        <section className="min-w-0">
          {current && (
            <div className="card p-4 mb-4 flex flex-wrap items-center gap-3 justify-between">
              <div className="min-w-0"><div className="font-extrabold text-navy">{current.name}</div><div className="text-xs text-ink-soft mt-0.5">{[current.survey_number && `Survey no. ${current.survey_number}`, current.location].filter(Boolean).join(' · ') || 'No survey number or location added'}</div>{current.description && <p className="text-xs text-ink-soft mt-1">{current.description}</p>}</div>
              <div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => setForm({ ...EMPTY, ...current })}><Pencil size={14} />{t('edit')}</button><button className="btn-ghost btn-sm !text-red-600" onClick={() => setDel(current)}><Trash2 size={14} />{t('delete')}</button></div>
            </div>)}
          <DocumentBrowser key={selected || 'all'} group="property" folderId={selected || undefined} emptyHint={current ? `Upload documents for ${current.name}. They will be linked to this property.` : undefined} />
        </section>
      </div>
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? 'Edit property' : 'Add property'}
        footer={<><button className="btn-ghost" onClick={() => setForm(null)}>{t('cancel')}</button><button className="btn-primary" disabled={busy || !form?.name?.trim()} onClick={save}>{busy ? '…' : t('save')}</button></>}>
        {form && <div className="space-y-4">
          <div><label className="label">Property name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Koyyuru farm land" maxLength={120} /></div>
          <div><label className="label">Survey number</label><input className="input" value={form.survey_number || ''} onChange={(e) => setForm({ ...form, survey_number: e.target.value })} maxLength={80} /></div>
          <div><label className="label">Location</label><input className="input" value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Village, mandal, district" maxLength={200} /></div>
          <div><label className="label">{t('description')}</label><textarea className="input min-h-[70px]" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={500} /></div>
        </div>}
      </Modal>
      <ConfirmationModal open={Boolean(del_)} title="Delete property" message={`“${del_?.name}” will be removed. Its documents stay in your locker, just no longer linked to this property.`} confirmLabel={t('delete')} onClose={() => setDel(null)}
        onConfirm={async () => { try { await del(`/folders/${del_.id}`); setSelected(null); toast.success('Property deleted'); reload(true); } catch (e) { toast.error(errMsg(e)); } }} />
    </div>
  );
}
