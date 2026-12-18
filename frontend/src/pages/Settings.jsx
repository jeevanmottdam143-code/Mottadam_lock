import { useState } from 'react';
import { Settings as Cog, Languages, Smartphone, Tags, Plus, Trash2, ShieldCheck } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import NotificationPrefs from '../components/NotificationPrefs.jsx';
import { InstallButton } from '../components/Banners.jsx';
import { LanguageSelect } from '../layouts/DashboardLayout.jsx';
import ErrorState from '../components/ErrorState.jsx';
import { get, post, del, errMsg } from '../services/api.js';
import { useAsync } from '../hooks/useAsync.js';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useInstall } from '../hooks/usePWA.js';
import { GROUPS } from '../utils/constants.js';

export default function Settings() {
  const { t } = useLang();
  const toast = useToast();
  const { installed } = useInstall();
  const { data, error, reload } = useAsync(() => get('/categories'), []);
  const [name, setName] = useState('');
  const [group, setGroup] = useState('personal');
  const custom = (data || []).filter((c) => !c.is_system);
  const add = async (e) => { e.preventDefault(); try { await post('/categories', { name, group_key: group }); setName(''); toast.success('Category added'); reload(true); } catch (er) { toast.error(errMsg(er)); } };
  const remove = async (c) => { try { await del(`/categories/${c.id}`); toast.success('Category removed. Its documents are now uncategorised.'); reload(true); } catch (er) { toast.error(errMsg(er)); } };
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader icon={Cog} title={t('nav_settings')} subtitle="Language, notifications, app and categories" />
      <section className="card p-5 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><Languages className="text-sky" /><div><div className="font-bold text-navy text-sm">{t('language')}</div><div className="text-xs text-ink-soft">English or తెలుగు</div></div></div><LanguageSelect /></section>
      <section className="card p-5"><h2 className="font-bold text-navy mb-2">{t('notif_prefs')}</h2><NotificationPrefs /></section>
      <section className="card p-5"><div className="flex items-center gap-3 mb-3"><Smartphone className="text-sky" /><div><div className="font-bold text-navy text-sm">Install the app</div><div className="text-xs text-ink-soft">Use Mottadams Lock like a native app on Android, iPhone or desktop.</div></div></div>
        {installed ? <p className="text-sm text-emerald-600 font-semibold flex items-center gap-2"><ShieldCheck size={16} />Installed on this device</p> : <div className="max-w-xs"><InstallButton /><p className="text-xs text-ink-faint mt-2">If no button is shown, use your browser menu → “Install app” / “Add to Home Screen”.</p></div>}</section>
      <section className="card p-5"><div className="flex items-center gap-3 mb-4"><Tags className="text-sky" /><div><div className="font-bold text-navy text-sm">Custom categories</div><div className="text-xs text-ink-soft">Add your own categories. They appear in the upload and edit forms.</div></div></div>
        <form onSubmit={add} className="flex flex-wrap gap-2 mb-4"><input className="input flex-1 min-w-[160px]" required maxLength={80} placeholder="e.g. Vehicle papers" value={name} onChange={(e) => setName(e.target.value)} /><select className="input !w-auto" value={group} onChange={(e) => setGroup(e.target.value)}>{GROUPS.map((g) => <option key={g.key} value={g.key}>{t(`group_${g.key}`)}</option>)}</select><button className="btn-primary"><Plus size={16} />{t('add')}</button></form>
        {error ? <ErrorState message={error} onRetry={reload} /> : custom.length === 0 ? <p className="text-sm text-ink-soft">No custom categories yet.</p> : <ul className="divide-y divide-line">{custom.map((c) => <li key={c.id} className="flex items-center justify-between py-2.5 text-sm"><span className="font-semibold">{c.name} <span className="chip bg-mist text-ink-soft ml-1">{t(`group_${c.group_key}`)}</span></span><button aria-label={`Delete ${c.name}`} className="p-2 text-red-500 hover:bg-red-50 rounded-lg" onClick={() => remove(c)}><Trash2 size={16} /></button></li>)}</ul>}
      </section>
    </div>
  );
}
