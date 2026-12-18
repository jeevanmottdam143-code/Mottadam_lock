import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, Settings as Cog } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import LoadingSkeleton from '../components/LoadingSkeleton.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';
import { NOTIF_ICON } from '../components/NotificationPanel.jsx';
import NotificationPrefs from '../components/NotificationPrefs.jsx';
import Modal from '../components/Modal.jsx';
import { get, post, del, errMsg } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { timeAgo } from '../utils/format.js';

const TABS = [['', 'All'], ['expiry', 'Expiry'], ['upload', 'Uploads'], ['download', 'Downloads'], ['family_invite', 'Family'], ['shared', 'Shared'], ['security', 'Security'], ['account', 'Account']];

export default function Notifications() {
  const { t } = useLang();
  const toast = useToast();
  const nav = useNavigate();
  const [type, setType] = useState('');
  const [prefs, setPrefs] = useState(false);
  const [clear, setClear] = useState(false);
  const { data, loading, error, reload } = useAsync(() => get('/notifications', { type: type || undefined, refresh: 1 }), [type]);
  const act = async (fn) => { try { await fn(); reload(true); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader icon={Bell} title={t('nav_notifications')} subtitle={data ? `${data.unread} unread` : ' '}
        actions={<div className="flex gap-2"><button className="btn-ghost btn-sm" onClick={() => act(() => post('/notifications/read-all'))} disabled={!data?.unread}><CheckCheck size={15} />{t('mark_all_read')}</button><button className="btn-ghost btn-sm" onClick={() => setPrefs(true)}><Cog size={15} />{t('notif_prefs')}</button></div>} />
      <div className="flex gap-1.5 overflow-x-auto pb-1">{TABS.map(([k, l]) => <button key={k} onClick={() => setType(k)} className={`chip !px-3.5 !py-1.5 !text-xs whitespace-nowrap ${type === k ? 'bg-navy text-white' : 'bg-white border border-line text-ink-soft'}`}>{l}</button>)}</div>
      {loading ? <LoadingSkeleton variant="rows" count={5} /> : error ? <ErrorState message={error} onRetry={reload} />
        : data.notifications.length === 0 ? <div className="card"><EmptyState icon={Bell} title={t('no_notifications')} hint="Expiry reminders, uploads, sharing and security alerts will appear here." /></div>
        : <div className="card divide-y divide-line">{data.notifications.map((n) => { const [Icon, tone] = NOTIF_ICON[n.type] || NOTIF_ICON.account; return (
          <div key={n.id} className={`flex gap-3.5 p-4 ${n.is_read ? '' : 'bg-sky-50/50'}`}>
            <div className={`w-10 h-10 rounded-xl grid place-items-center shrink-0 ${tone}`}><Icon size={19} /></div>
            <button className="min-w-0 flex-1 text-left" onClick={() => { if (!n.is_read) post(`/notifications/${n.id}/read`).catch(() => {}); if (n.link) nav(n.link); else reload(true); }}>
              <div className="text-sm font-bold text-navy">{n.title}{!n.is_read && <span className="inline-block w-2 h-2 rounded-full bg-sky ml-2" />}</div>{n.body && <div className="text-sm text-ink-soft mt-0.5">{n.body}</div>}<div className="text-[11px] text-ink-faint mt-1">{timeAgo(n.created_at)}</div></button>
            <div className="flex flex-col sm:flex-row gap-1 shrink-0">{!n.is_read && <button className="btn-ghost btn-sm" onClick={() => act(() => post(`/notifications/${n.id}/read`))}>{t('mark_read')}</button>}<button aria-label="Delete notification" className="p-2 text-ink-faint hover:text-red-600 hover:bg-red-50 rounded-lg" onClick={() => act(() => del(`/notifications/${n.id}`))}><Trash2 size={16} /></button></div>
          </div>); })}</div>}
      {data?.notifications.length > 0 && <button className="text-xs font-semibold text-red-600" onClick={() => setClear(true)}>Delete all notifications</button>}
      <Modal open={prefs} onClose={() => setPrefs(false)} title={t('notif_prefs')}><NotificationPrefs /></Modal>
      <ConfirmationModal open={clear} title="Delete all notifications" message="All notifications will be removed. This cannot be undone." confirmLabel={t('delete')} onClose={() => setClear(false)} onConfirm={() => act(() => del('/notifications'))} />
    </div>
  );
}
