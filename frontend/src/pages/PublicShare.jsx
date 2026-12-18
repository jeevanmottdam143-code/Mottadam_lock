import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Lock, Download, Eye, Flag, FileWarning, ShieldCheck, Loader2 } from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { FileBadge } from '../components/DocParts.jsx';
import { api, errMsg, triggerDownload } from '../services/api.js';
import { formatBytes, formatDateTime } from '../utils/format.js';

/** Public page for secure links: /s/:token (no account required) */
export default function PublicShare() {
  const { token } = useParams();
  const [meta, setMeta] = useState(null);
  const [err, setErr] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [blob, setBlob] = useState(null);
  const [report, setReport] = useState(null);

  useEffect(() => { api.get(`/public/share/${token}`).then((r) => setMeta(r.data)).catch((e) => setErr(errMsg(e))); }, [token]);
  useEffect(() => () => blob && URL.revokeObjectURL(blob), [blob]);

  const access = async (download) => {
    setBusy(true); setErr('');
    try {
      const { data } = await api.post(`/public/share/${token}/access`, { password: pw || null, download });
      if (download) return triggerDownload(data.url, data.file_name);
      if (['pdf', 'jpg', 'jpeg', 'png'].includes(meta.ext)) {
        const r = await fetch(data.url); const b = await r.blob();
        setBlob(URL.createObjectURL(new Blob([b], { type: meta.ext === 'pdf' ? 'application/pdf' : b.type })));
      } else triggerDownload(data.url, data.file_name);
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };
  const sendReport = async () => { try { await api.post(`/public/share/${token}/report`, { reason: report }); setReport('sent'); } catch (e) { setErr(errMsg(e)); } };

  return (
    <div className="min-h-screen bg-mist pt-safe"><header className="bg-white border-b border-line"><div className="max-w-3xl mx-auto px-5 h-16 flex items-center"><Logo size={36} /></div></header>
      <main className="max-w-3xl mx-auto px-5 py-10">
        {!meta && !err && <div className="text-center text-ink-soft py-20"><Loader2 className="animate-spin mx-auto" /></div>}
        {!meta && err && <div className="card p-10 text-center"><FileWarning className="mx-auto text-ink-faint mb-3" size={34} /><h1 className="font-extrabold text-navy">This link is not available</h1><p className="text-sm text-ink-soft mt-2">{err}</p></div>}
        {meta && (<div className="card p-6 sm:p-8">
          <div className="flex items-center gap-4"><FileBadge ext={meta.ext} size={56} /><div className="min-w-0"><h1 className="font-extrabold text-navy break-words">{meta.file_name}</h1><p className="text-xs text-ink-soft mt-1">{formatBytes(meta.size_bytes)} · link expires {formatDateTime(meta.expires_at)}</p></div></div>
          {meta.requires_password && <div className="mt-6"><label className="label flex items-center gap-1.5"><Lock size={12} />This link is password protected</label><input type="password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Enter the password you were given" autoComplete="off" /></div>}
          {err && <p role="alert" className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{err}</p>}
          <div className="flex flex-wrap gap-2 mt-6"><button className="btn-primary" disabled={busy || (meta.requires_password && !pw)} onClick={() => access(false)}><Eye size={16} />View</button><button className="btn-ghost" disabled={busy || (meta.requires_password && !pw)} onClick={() => access(true)}><Download size={16} />Download</button></div>
          {blob && (meta.ext === 'pdf' ? <iframe title="Document" src={blob} className="w-full h-[70vh] mt-6 rounded-xl border border-line" /> : <img src={blob} alt="Document" className="max-w-full mt-6 rounded-xl border border-line" />)}
          <div className="mt-8 pt-5 border-t border-line flex flex-wrap items-center justify-between gap-3 text-xs text-ink-faint"><span className="flex items-center gap-1.5"><ShieldCheck size={14} />Shared securely with Mottadams Lock. This link will stop working when it expires or the owner revokes it.</span>
            {report === null ? <button className="flex items-center gap-1 font-semibold hover:text-red-600" onClick={() => setReport('')}><Flag size={13} />Report this link</button> : report === 'sent' ? <span className="text-emerald-600 font-semibold">Report sent. Thank you.</span> : <span className="flex gap-2 w-full sm:w-auto"><input className="input !py-1.5 !text-xs" placeholder="What is wrong?" value={report} onChange={(e) => setReport(e.target.value)} /><button className="btn-danger btn-sm" disabled={report.trim().length < 3} onClick={sendReport}>Send</button></span>}</div>
        </div>)}
      </main></div>
  );
}
