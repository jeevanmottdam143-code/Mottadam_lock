import { useState } from 'react';
import { patch, errMsg } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const ROWS = [['notify_expiry', 'Expiry reminders', '30, 15, 7 and 1 day before, and when a document expires'], ['notify_sharing', 'Sharing and family', 'Invitations and documents shared with you'], ['notify_activity', 'Upload and download activity', 'Uploads, and downloads of your shared documents'], ['notify_email', 'Also send by e-mail', 'Only works if the server has e-mail (SMTP) configured. In-app notifications always work.']];

export default function NotificationPrefs() {
  const { profile, loadProfile } = useAuth();
  const toast = useToast();
  const [s, setS] = useState(profile?.settings || {});
  const toggle = async (k) => {
    const next = { ...s, [k]: !s[k] }; setS(next);
    try { await patch('/settings', { [k]: next[k] }); loadProfile(); } catch (e) { setS(s); toast.error(errMsg(e)); }
  };
  return (
    <ul className="divide-y divide-line">{ROWS.map(([k, label, hint]) => (
      <li key={k} className="flex items-center justify-between gap-4 py-3.5"><div><div className="text-sm font-bold text-navy">{label}</div><div className="text-xs text-ink-soft mt-0.5">{hint}</div></div>
        <button role="switch" aria-checked={Boolean(s[k])} aria-label={label} onClick={() => toggle(k)} className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${s[k] ? 'bg-sky' : 'bg-slate-300'}`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${s[k] ? 'left-[22px]' : 'left-0.5'}`} /></button></li>))}</ul>
  );
}
