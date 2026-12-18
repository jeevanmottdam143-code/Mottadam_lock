import { useCallback, useEffect, useRef, useState } from 'react';
import { UploadCloud, Camera, X, CheckCircle2, AlertCircle, Loader2, FileText } from 'lucide-react';
import Modal from './Modal.jsx';
import DocumentForm, { EMPTY_META } from './DocumentForm.jsx';
import { api, get, errMsg } from '../services/api.js';
import { ACCEPT, ALLOWED_EXT, MAX_FILE_MB, formatBytes } from '../utils/format.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

/** Upload panel (used inside the modal and on the /upload page). One request per file so every file gets its own progress and error. */
export function UploadPanel({ group, folderId, onDone }) {
  const { t } = useLang();
  const toast = useToast();
  const [cats, setCats] = useState([]);
  const [folders, setFolders] = useState([]);
  const [meta, setMeta] = useState({ ...EMPTY_META, folder_id: folderId || '' });
  const [items, setItems] = useState([]); // {id,file,status,progress,error}
  const [drag, setDrag] = useState(false);
  const input = useRef(null), cam = useRef(null);

  useEffect(() => { Promise.all([get('/categories'), get('/folders')]).then(([c, f]) => { setCats(c); setFolders(f); }).catch((e) => toast.error(errMsg(e))); }, []); // eslint-disable-line

  const add = useCallback((fileList) => {
    const next = [];
    for (const file of Array.from(fileList)) {
      const ext = file.name.split('.').pop().toLowerCase();
      let error = null;
      if (!ALLOWED_EXT.includes(ext)) error = `.${ext} is not supported`;
      else if (file.size > MAX_FILE_MB * 1048576) error = `Larger than ${MAX_FILE_MB} MB`;
      else if (file.size === 0) error = 'File is empty';
      next.push({ id: crypto.randomUUID(), file, status: error ? 'error' : 'ready', progress: 0, error });
    }
    setItems((s) => [...s, ...next]);
  }, []);

  const busy = items.some((i) => i.status === 'uploading');
  const ready = items.filter((i) => i.status === 'ready' || (i.status === 'error' && i.retry));

  const uploadAll = async () => {
    let ok = 0;
    for (const it of items.filter((i) => i.status === 'ready')) {
      setItems((s) => s.map((x) => (x.id === it.id ? { ...x, status: 'uploading', progress: 0, error: null } : x)));
      const fd = new FormData();
      fd.append('file', it.file);
      const single = items.filter((i) => i.status !== 'error' || i.retry).length === 1;
      Object.entries(meta).forEach(([k, v]) => { if (v && (k !== 'title' || single)) fd.append(k, v); });
      try {
        await api.post('/documents', fd, { timeout: 0, onUploadProgress: (e) => setItems((s) => s.map((x) => (x.id === it.id ? { ...x, progress: Math.round((e.loaded / (e.total || it.file.size)) * 100) } : x))) });
        ok += 1;
        setItems((s) => s.map((x) => (x.id === it.id ? { ...x, status: 'done', progress: 100 } : x)));
      } catch (e) {
        setItems((s) => s.map((x) => (x.id === it.id ? { ...x, status: 'error', retry: true, error: errMsg(e) } : x)));
      }
    }
    if (ok) { toast.success(`${ok} document${ok > 1 ? 's' : ''} uploaded`); onDone?.(); }
  };

  const retry = (id) => setItems((s) => s.map((x) => (x.id === id ? { ...x, status: 'ready', error: null } : x)));
  const single = items.filter((i) => i.status !== 'error' || i.retry).length === 1;

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
        className={`rounded-2xl border-2 border-dashed p-7 text-center transition-colors ${drag ? 'border-sky bg-sky-50' : 'border-line bg-mist/50'}`}>
        <UploadCloud className="mx-auto text-sky mb-2" size={34} />
        <p className="font-bold text-navy text-sm">{t('drop_files')}</p>
        <p className="text-xs text-ink-soft mt-1">PDF, DOC, DOCX, JPG, PNG, XLS, XLSX, PPT, PPTX · up to {MAX_FILE_MB} MB each</p>
        <div className="flex flex-wrap gap-2 justify-center mt-4">
          <button type="button" className="btn-primary btn-sm" onClick={() => input.current.click()}><FileText size={15} />{t('choose_files')}</button>
          <button type="button" className="btn-ghost btn-sm" onClick={() => cam.current.click()}><Camera size={15} />{t('scan_camera')}</button>
        </div>
        <input ref={input} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        <input ref={cam} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      </div>

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.id} className="rounded-xl border border-line p-3">
              <div className="flex items-center gap-3">
                {i.status === 'done' ? <CheckCircle2 size={18} className="text-emerald-500 shrink-0" /> : i.status === 'error' ? <AlertCircle size={18} className="text-red-500 shrink-0" /> : i.status === 'uploading' ? <Loader2 size={18} className="animate-spin text-sky shrink-0" /> : <FileText size={18} className="text-ink-faint shrink-0" />}
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold truncate">{i.file.name}</div><div className="text-[11px] text-ink-faint">{formatBytes(i.file.size)}</div></div>
                {i.status === 'error' && i.retry && <button className="text-xs font-semibold text-sky" onClick={() => retry(i.id)}>{t('retry')}</button>}
                {(i.status === 'ready' || i.status === 'error') && <button aria-label="Remove file" onClick={() => setItems((s) => s.filter((x) => x.id !== i.id))} className="text-ink-faint hover:text-ink"><X size={16} /></button>}
              </div>
              {i.status === 'uploading' && <div className="h-1.5 bg-sky-50 rounded-full mt-2.5 overflow-hidden"><div className="h-full bg-sky transition-all" style={{ width: `${i.progress}%` }} /></div>}
              {i.error && <p className="text-xs text-red-600 mt-1.5 pl-[30px]">{i.error}</p>}
            </li>))}
        </ul>)}

      <div>
        <h3 className="font-bold text-navy text-sm mb-3">Document details {!single && items.length > 1 && <span className="font-normal text-ink-soft">(applied to all files; each keeps its file name as title)</span>}</h3>
        <DocumentForm value={meta} onChange={setMeta} categories={cats} folders={folders} group={group} showTitle={single} />
      </div>
      <button className="btn-primary w-full" disabled={busy || !items.some((i) => i.status === 'ready')} onClick={uploadAll}>
        {busy ? <><Loader2 size={16} className="animate-spin" />{t('uploading')}</> : <><UploadCloud size={16} />{t('upload')}{items.filter((i) => i.status === 'ready').length > 1 ? ` ${items.filter((i) => i.status === 'ready').length} files` : ''}</>}
      </button>
    </div>
  );
}

export default function UploadModal({ open, onClose, group, folderId, onDone }) {
  const { t } = useLang();
  return <Modal open={open} onClose={onClose} title={t('nav_upload')} wide><UploadPanel group={group} folderId={folderId} onDone={() => { onDone?.(); }} /></Modal>;
}
