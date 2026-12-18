import { useState } from 'react';
import { Folder as FolderIcon, Plus, Pencil, Trash2, ArrowLeft } from 'lucide-react';
import DocumentBrowser from '../components/DocumentBrowser.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Modal from '../components/Modal.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import { get, post, patch, del, errMsg } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function Folders() {
  const { t } = useLang();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => get('/folders', { kind: 'general' }), []);
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [rm, setRm] = useState(null);
  const folder = data?.find((f) => f.id === open);

  const save = async () => {
    try { const b = { name: form.name, description: form.description, kind: 'general' }; const r = form.id ? await patch(`/folders/${form.id}`, b) : await post('/folders', b); toast.success(form.id ? 'Folder renamed' : 'Folder created'); setForm(null); reload(true); if (!form.id) setOpen(r.id); }
    catch (e) { toast.error(errMsg(e)); }
  };

  if (folder) return (
    <div className="space-y-4">
      <button className="btn-ghost btn-sm" onClick={() => setOpen(null)}><ArrowLeft size={15} />{t('nav_folders')}</button>
      <DocumentBrowser key={folder.id} folderId={folder.id} header={<PageHeader icon={FolderIcon} title={folder.name} subtitle={folder.description || 'Custom folder'} />} emptyHint="Upload a document here, or edit an existing document and choose this folder." />
    </div>);

  return (
    <div className="space-y-5">
      <PageHeader icon={FolderIcon} title={t('nav_folders')} subtitle="Group documents your own way" actions={<button className="btn-primary" onClick={() => setForm({ name: '', description: '' })}><Plus size={16} />New folder</button>} />
      {loading ? <LoadingSkeleton /> : error ? <ErrorState message={error} onRetry={reload} /> : data.length === 0
        ? <div className="card"><EmptyState icon={FolderIcon} title="No folders yet" hint="Create a folder such as “Home loan” or “Children” and add documents to it." action={<button className="btn-primary" onClick={() => setForm({ name: '', description: '' })}><Plus size={16} />New folder</button>} /></div>
        : <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">{data.map((f) => (
          <div key={f.id} className="card p-4 hover:border-sky-200 cursor-pointer" onClick={() => setOpen(f.id)}>
            <div className="flex items-start justify-between"><div className="w-11 h-11 rounded-xl bg-sky-50 text-sky grid place-items-center"><FolderIcon size={21} /></div>
              <div className="flex" onClick={(e) => e.stopPropagation()}><button aria-label="Rename folder" className="p-1.5 text-ink-soft hover:bg-mist rounded-lg" onClick={() => setForm(f)}><Pencil size={15} /></button><button aria-label="Delete folder" className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg" onClick={() => setRm(f)}><Trash2 size={15} /></button></div></div>
            <div className="font-bold text-navy mt-3 truncate">{f.name}</div><div className="text-xs text-ink-soft">{f.document_count} document{f.document_count === 1 ? '' : 's'}</div>
          </div>))}</div>}
      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? 'Rename folder' : 'New folder'} footer={<><button className="btn-ghost" onClick={() => setForm(null)}>{t('cancel')}</button><button className="btn-primary" disabled={!form?.name?.trim()} onClick={save}>{t('save')}</button></>}>
        {form && <div className="space-y-4"><div><label className="label">Folder name *</label><input autoFocus className="input" maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && form.name.trim() && save()} /></div><div><label className="label">{t('description')}</label><input className="input" maxLength={500} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div></div>}
      </Modal>
      <ConfirmationModal open={Boolean(rm)} title="Delete folder" message={`“${rm?.name}” will be deleted. Its documents stay in your locker.`} confirmLabel={t('delete')} onClose={() => setRm(null)} onConfirm={async () => { try { await del(`/folders/${rm.id}`); toast.success('Folder deleted'); reload(true); } catch (e) { toast.error(errMsg(e)); } }} />
    </div>
  );
}
