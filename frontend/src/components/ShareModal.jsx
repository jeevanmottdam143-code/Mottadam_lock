import { useEffect, useState } from 'react';
import { Link2, Users, Copy, Check, Lock } from 'lucide-react';
import Modal from './Modal.jsx';
import { get, post, errMsg } from '../services/api.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const EXPIRY = [[1, '1 hour'], [24, '24 hours'], [168, '7 days'], [720, '30 days']];

export default function ShareModal({ doc, onClose }) {
  const { t } = useLang();
  const toast = useToast();
  const [tab, setTab] = useState('link');
  const [hours, setHours] = useState(24);
  const [password, setPassword] = useState('');
  const [maxViews, setMaxViews] = useState('');
  const [created, setCreated] = useState(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [members, setMembers] = useState(null);
  const [memberId, setMemberId] = useState('');
  const [perm, setPerm] = useState('view');

  useEffect(() => { setCreated(null); setPassword(''); setMaxViews(''); setTab('link'); setCopied(false); }, [doc?.id]);
  useEffect(() => {
    if (!doc || tab !== 'family' || members) return;
    get('/family').then((f) => setMembers(f.owned.flatMap((g) => g.members.filter((m) => m.status === 'active').map((m) => ({ ...m, group: g.name}))))).catch((e) => toast.error(errMsg(e)));
  }, [doc, tab]); // eslint-disable-line

  const makeLink = async () => {
    setBusy(true);
    try { setCreated(await post('/shares', { document_id: doc.id, expires_in_hours: hours, password: password || null, max_views: maxViews ? Number(maxViews) : null })); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(created.url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { toast.error('Copy failed - select the link and copy it manually.'); } };
  const shareFamily = async () => {
    setBusy(true);
    try { await post('/family/share', { document_id: doc.id, member_id: memberId, permission: perm }); toast.success('Shared with your family member'); onClose(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const chosen = members?.find((m) => m.id === memberId);

  return (
    <Modal open={Boolean(doc)} onClose={onClose} title={`${t('share')}: ${doc?.title || ''}`}>
      <div className="flex gap-1 p-1 bg-mist rounded-xl mb-5">
        {[['link', Link2, 'Secure link'], ['family', Users, t('nav_family')]].map(([k, Icon, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold ${tab === k ? 'bg-white shadow-card text-navy' : 'text-ink-soft'}`}><Icon size={15} />{label}</button>))}
      </div>
      {tab === 'link' && (created ? (
        <div className="space-y-3">
          <p className="text-sm text-ink-soft">{created.note}</p>
          <div className="flex gap-2"><input readOnly className="input font-mono text-xs" value={created.url} onFocus={(e) => e.target.select()} /><button className="btn-primary shrink-0" onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? 'Copied' : 'Copy'}</button></div>
          <p className="text-xs text-ink-faint">Expires {new Date(created.expires_at).toLocaleString()}. Revoke it any time from Shared Documents.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div><label className="label">Link expires after</label><select className="input" value={hours} onChange={(e) => setHours(Number(e.target.value))}>{EXPIRY.map(([h, l]) => <option key={h} value={h}>{l}</option>)}</select></div>
          <div><label className="label flex items-center gap-1.5"><Lock size={12} />Password (optional)</label><input className="input" type="text" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Share it with the recipient separately" /></div>
          <div><label className="label">Maximum views (optional)</label><input className="input" type="number" min="1" max="1000" value={maxViews} onChange={(e) => setMaxViews(e.target.value)} /></div>
          <button className="btn-primary w-full" disabled={busy} onClick={makeLink}>{busy ? '…' : 'Create secure link'}</button>
        </div>))}
      {tab === 'family' && (
        members === null ? <p className="text-sm text-ink-soft">{t('loading')}</p>
        : members.length === 0 ? <p className="text-sm text-ink-soft">You have no active family members yet. Create a group and invite people on the Family Locker page. They must accept before you can share.</p>
        : (<div className="space-y-4">
          <div><label className="label">Family member</label><select className="input" value={memberId} onChange={(e) => setMemberId(e.target.value)}><option value="">Select…</option>{members.map((m) => <option key={m.id} value={m.id}>{m.name || m.email} ({m.group})</option>)}</select></div>
          <div><label className="label">Access to this document</label><select className="input" value={perm} onChange={(e) => setPerm(e.target.value)}><option value="view">{t('perm_view')}</option><option value="download" disabled={chosen && chosen.permission === 'view'}>{t('perm_download')}</option></select></div>
          <p className="text-xs text-ink-faint">Only this document is shared. Everything else in your locker stays private.</p>
          <button className="btn-primary w-full" disabled={busy || !memberId} onClick={shareFamily}>{busy ? '…' : t('share')}</button>
        </div>))}
    </Modal>
  );
}
