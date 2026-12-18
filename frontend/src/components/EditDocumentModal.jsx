import { useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import DocumentForm, { EMPTY_META } from './DocumentForm.jsx';
import { get, patch, errMsg } from '../services/api.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const KEYS = Object.keys(EMPTY_META);

export default function EditDocumentModal({ doc, mode = 'edit', onClose, onSaved }) {
  const { t } = useLang();
  const toast = useToast();
  const [meta, setMeta] = useState(EMPTY_META);
  const [cats, setCats] = useState([]);
  const [folders, setFolders] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!doc) return;
    setErr(''); setMeta(Object.fromEntries(KEYS.map((k) => [k, doc[k] ?? ''])));
    if (mode === 'edit') Promise.all([get('/categories'), get('/folders')]).then(([c, f]) => { setCats(c); setFolders(f); }).catch(() => {});
  }, [doc, mode]);

  const save = async () => {
    setBusy(true); setErr('');
    try {
      const body = mode === 'rename' ? { title: meta.title } : Object.fromEntries(KEYS.map((k) => [k, meta[k] === '' ? null : meta[k]]));
      if (!body.title) throw new Error('Title is required');
      const updated = await patch(`/documents/${doc.id}`, body);
      toast.success('Saved'); onSaved?.(updated); onClose();
    } catch (e) { setErr(errMsg(e, e.message)); } finally { setBusy(false); }
  };

  return (
    <Modal open={Boolean(doc)} onClose={onClose} title={mode === 'rename' ? t('rename') : t('edit')} wide={mode === 'edit'}
      footer={<><button className="btn-ghost" onClick={onClose}>{t('cancel')}</button><button className="btn-primary" onClick={save} disabled={busy}>{busy ? '…' : t('save')}</button></>}>
      {err && <div className="mb-4 text-sm bg-red-50 text-red-700 border border-red-200 rounded-xl px-4 py-3">{err}</div>}
      {mode === 'rename'
        ? <div><label className="label">{t('title')}</label><input autoFocus className="input" value={meta.title} maxLength={200} onChange={(e) => setMeta({ ...meta, title: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} /></div>
        : <DocumentForm value={meta} onChange={setMeta} categories={cats} folders={folders} />}
    </Modal>
  );
}
