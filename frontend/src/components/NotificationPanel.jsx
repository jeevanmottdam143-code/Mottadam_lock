import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CalendarClock, UploadCloud, Download, Users, Share2, ShieldAlert, UserCog, CheckCheck } from 'lucide-react';
import { get, post } from '../services/api.js';
import { timeAgo } from '../utils/format.js';
import { useLang } from '../context/LangContext.jsx';

export const NOTIF_ICON = { expiry: [CalendarClock, 'bg-amber-50 text-amber-600'], upload: [UploadCloud, 'bg-sky-50 text-sky'], download: [Download, 'bg-indigo-50 text-indigo-600'], family_invite: [Users, 'bg-teal-50 text-teal-600'], shared: [Share2, 'bg-sky-50 text-sky'], security: [ShieldAlert, 'bg-red-50 text-red-600'], account: [UserCog, 'bg-slate-100 text-slate-600'] };

export default function NotificationPanel({ refreshKey }) {
  const { t } = useLang();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ notifications: [], unread: 0 });
  const ref = useRef(null);
  const load = () => get('/notifications').then(setData).catch(() => {});
  useEffect(() => { load(); const id = setInterval(load, 60000); return () => clearInterval(id); }, [refreshKey]); // eslint-disable-line
  useEffect(() => {
    if (!open) return undefined;
    load();
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, [open]);

  const go = async (n) => { setOpen(false); if (!n.is_read) { post(`/notifications/${n.id}/read`).catch(() => {}); } if (n.link) nav(n.link); load(); };
  const readAll = async () => { await post('/notifications/read-all'); load(); };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-label={t('nav_notifications')} className="relative p-2.5 rounded-xl hover:bg-white text-ink-soft"><Bell size={20} />
        {data.unread > 0 && <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold grid place-items-center">{data.unread > 9 ? '9+' : data.unread}</span>}
      </button>
      {open && (
        <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto top-16 sm:top-12 sm:right-0 sm:w-[380px] z-50 card shadow-pop overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-line"><b className="text-navy text-sm">{t('nav_notifications')}</b>
            <button onClick={readAll} disabled={!data.unread} className="text-xs font-semibold text-sky disabled:text-ink-faint flex items-center gap-1"><CheckCheck size={14} />{t('mark_all_read')}</button></div>
          <div className="max-h-[60vh] overflow-y-auto divide-y divide-line">
            {data.notifications.length === 0 && <p className="text-center text-sm text-ink-soft py-10">{t('no_notifications')}</p>}
            {data.notifications.slice(0, 8).map((n) => { const [Icon, tone] = NOTIF_ICON[n.type] || NOTIF_ICON.account; return (
              <button key={n.id} onClick={() => go(n)} className={`w-full text-left flex gap-3 px-4 py-3 hover:bg-mist ${n.is_read ? '' : 'bg-sky-50/50'}`}>
                <div className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 ${tone}`}><Icon size={17} /></div>
                <div className="min-w-0"><div className="text-[13px] font-semibold text-navy leading-snug">{n.title}</div><div className="text-[11px] text-ink-faint mt-0.5">{timeAgo(n.created_at)}</div></div>
              </button>); })}
          </div>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block text-center text-sm font-semibold text-sky py-3 border-t border-line">{t('view_all')}</Link>
        </div>)}
    </div>
  );
}
