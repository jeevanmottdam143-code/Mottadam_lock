import { useEffect, useState } from 'react';
import { Download, ExternalLink, FileWarning, Loader2 } from 'lucide-react';
import Modal from './Modal.jsx';
import { fetchFileUrl, triggerDownload, errMsg } from '../services/api.js';
import { useLang } from '../context/LangContext.jsx';

const PREVIEWABLE = ['pdf', 'jpg', 'jpeg', 'png'];

/** Previews PDFs and images. Files are fetched through a short-lived signed URL into memory (blob) - nothing is cached or stored. */
export default function DocumentPreview({ doc, onClose, urlPath }) {
  const { t } = useLang();
  const [state, setState] = useState({ loading: true, error: null, blobUrl: null, signed: null });
  const base = urlPath || `/documents/${doc?.id}/url`;
  const canPreview = PREVIEWABLE.includes(doc?.file_ext);

  useEffect(() => {
    if (!doc) return undefined;
    let revoke = null, alive = true;
    setState({ loading: true, error: null, blobUrl: null, signed: null });
    (async () => {
      try {
        const { url } = await fetchFileUrl(base, false);
        if (!alive) return;
        if (!canPreview) return setState({ loading: false, error: null, blobUrl: null, signed: url });
       if (doc.file_ext !== 'pdf') {
  setState({
    loading: false,
    error: null,
    blobUrl: url,
    signed: url
  });
  return;
}

const res = await fetch(url);
if (!res.ok) throw new Error('The file could not be loaded.');

const blob = await res.blob();

revoke = URL.createObjectURL(
  new Blob([blob], { type: 'application/pdf' })
);

if (alive) {
  setState({
    loading: false,
    error: null,
    blobUrl: revoke,
    signed: url
  });
}
      } catch (e) { if (alive) setState({ loading: false, error: errMsg(e, e.message), blobUrl: null, signed: null }); }
    })();
    return () => { alive = false; if (revoke) URL.revokeObjectURL(revoke); };
  }, [doc?.id]); // eslint-disable-line

   // Do not render preview when no document is selected.
  if (!doc) return null;


  const download = async () => { try { const { url, file_name } = await fetchFileUrl(base, true); triggerDownload(url, file_name); } catch (e) { setState((s) => ({ ...s, error: errMsg(e) })); } };

  return (
    <Modal open={Boolean(doc)} onClose={onClose} title={doc?.title || doc?.file_name || ''} wide tall
      footer={<>
        {state.signed && <a className="btn-ghost" href={state.signed} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} />Open in new tab</a>}
        <button className="btn-primary" onClick={download}><Download size={16} />{t('download')}</button>
      </>}>
      <div className="h-full min-h-[50vh] flex items-center justify-center bg-mist rounded-xl overflow-hidden">
        {state.loading && <div className="text-ink-soft flex items-center gap-2 text-sm"><Loader2 className="animate-spin" size={18} />{t('loading')}</div>}
        {state.error && <div className="text-center p-6 text-sm text-red-600"><FileWarning className="mx-auto mb-2" />{state.error}</div>}
        {!state.loading && !state.error && !canPreview && <div className="text-center p-8"><FileWarning className="mx-auto mb-3 text-ink-faint" size={32} /><p className="font-semibold text-navy">Preview is not available for .{doc?.file_ext} files</p><p className="text-sm text-ink-soft mt-1">Download the file to open it on your device.</p></div>}
        {state.blobUrl && doc.file_ext === 'pdf' && <iframe title={doc.title} src={state.blobUrl} className="w-full h-full min-h-[60vh] bg-white" />}
        {state.blobUrl && doc.file_ext !== 'pdf' && <img src={state.blobUrl} alt={doc.title} className="max-w-full max-h-[70vh] object-contain" />}
      </div>
    </Modal>
  );
}
