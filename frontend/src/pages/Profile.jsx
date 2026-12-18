import { useRef, useState } from 'react';
import { User, ShieldCheck, ShieldAlert, Camera, KeyRound, MonitorSmartphone, Mail, CalendarDays, LogOut } from 'lucide-react';
import PageHeader from '../components/PageHeader.jsx';
import { api, patch, post, errMsg } from '../services/api.js';
import { supabase } from '../services/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatDateTime, initials } from '../utils/format.js';
import NotificationPrefs from '../components/NotificationPrefs.jsx';
import { LanguageSelect } from '../layouts/DashboardLayout.jsx';
import ConfirmationModal from '../components/ConfirmationModal.jsx';

export const validPassword = (p) => (p.length < 8 ? 'Use at least 8 characters.' : !/[A-Za-z]/.test(p) || !/\d/.test(p) ? 'Include at least one letter and one number.' : null);

export default function Profile() {
  const { t, lang } = useLang();
  const { profile, user, loadProfile, signOut } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ full_name: profile.full_name || '', mobile: profile.mobile || '' });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState('');
  const [confirmAll, setConfirmAll] = useState(false);
  const file = useRef(null);

  const saveProfile = async (e) => {
    e.preventDefault(); setBusy('profile');
    try { await patch('/me', form); await loadProfile(); toast.success('Profile updated'); } catch (er) { toast.error(errMsg(er)); } finally { setBusy(''); }
  };
  const avatar = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const fd = new FormData(); fd.append('file', f); setBusy('avatar');
    try { await api.post('/me/avatar', fd); await loadProfile(); toast.success('Profile picture updated'); } catch (er) { toast.error(errMsg(er)); } finally { setBusy(''); }
  };
  const changePw = async (e) => {
    e.preventDefault();
    const bad = validPassword(pw.next); if (bad) return toast.error(bad);
    if (pw.next !== pw.confirm) return toast.error('The new passwords do not match.');
    setBusy('pw');
    try {
      const { error: re } = await supabase.auth.signInWithPassword({ email: profile.email, password: pw.current });
      if (re) throw new Error('Your current password is incorrect.');
      const { error } = await supabase.auth.updateUser({ password: pw.next });
      if (error) throw error;
      post('/auth/event', { event: 'password_changed' }).catch(() => {});
      setPw({ current: '', next: '', confirm: '' }); toast.success('Password changed');
    } catch (er) { toast.error(er.message || errMsg(er)); } finally { setBusy(''); }
  };
  const others = async () => { const { error } = await supabase.auth.signOut({ scope: 'others' }); if (error) return toast.error(error.message); post('/auth/event', { event: 'signout_others' }).catch(() => {}); toast.success('Signed out of all other devices'); };
  const everywhere = async () => { post('/auth/event', { event: 'signout_all' }).catch(() => {}); await supabase.auth.signOut({ scope: 'global' }); };

  const checks = [[profile.email_verified, 'Email verified', 'Verify your email from the link we sent you.'], [true, 'Private storage', 'Files are never public'], [true, 'Signed links only', 'Short-lived access to files']];
  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader icon={User} title={t('nav_profile')} subtitle="Your account and security" />
      <div className="grid md:grid-cols-3 gap-5">
        <section className="card p-6 text-center md:row-span-1">
          <div className="relative w-24 h-24 mx-auto">{profile.avatar_url ? <img src={profile.avatar_url} alt="" className="w-24 h-24 rounded-3xl object-cover" /> : <div className="w-24 h-24 rounded-3xl bg-navy text-white text-2xl font-extrabold grid place-items-center">{initials(profile.full_name || profile.email)}</div>}
            <button aria-label="Change profile picture" disabled={busy === 'avatar'} onClick={() => file.current.click()} className="absolute -bottom-1 -right-1 w-9 h-9 rounded-xl bg-sky text-white grid place-items-center shadow-pop"><Camera size={16} /></button>
            <input ref={file} type="file" accept="image/png,image/jpeg" className="hidden" onChange={avatar} /></div>
          <div className="font-extrabold text-navy mt-4">{profile.full_name || 'Your name'}</div><div className="text-xs text-ink-soft break-all">{profile.email}</div>
          <div className="text-xs text-ink-faint mt-3 flex items-center justify-center gap-1.5"><CalendarDays size={13} />Member since {formatDate(profile.created_at, lang)}</div>
        </section>
        <section className="card p-5 md:col-span-2">
          <h2 className="font-bold text-navy mb-4 flex items-center gap-2"><ShieldCheck size={18} className="text-sky" />{t('profile_security')}</h2>
          <ul className="space-y-2.5">{checks.map(([ok, l, h]) => <li key={l} className="flex items-center gap-3 text-sm">{ok ? <ShieldCheck size={18} className="text-emerald-500 shrink-0" /> : <ShieldAlert size={18} className="text-amber-500 shrink-0" />}<span className="font-semibold">{l}</span><span className="text-xs text-ink-faint">{ok ? '' : h}</span></li>)}</ul>
          <p className="text-xs text-ink-faint mt-4">Last sign-in: {formatDateTime(profile.last_sign_in_at, lang)}</p>
        </section>
      </div>
      <form onSubmit={saveProfile} className="card p-5 grid sm:grid-cols-2 gap-4">
        <h2 className="font-bold text-navy sm:col-span-2">Edit profile</h2>
        <div><label className="label">{t('full_name')}</label><input className="input" required maxLength={120} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
        <div><label className="label">{t('mobile')}</label><input className="input" inputMode="tel" placeholder="+91 98765 43210" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></div>
        <div><label className="label flex items-center gap-1.5"><Mail size={12} />{t('email')}</label><input className="input" value={profile.email} disabled /></div>
        <div><label className="label">{t('language')}</label><LanguageSelect /></div>
        <div className="sm:col-span-2"><button className="btn-primary" disabled={busy === 'profile'}>{busy === 'profile' ? '…' : t('save')}</button></div>
      </form>
      <form onSubmit={changePw} className="card p-5 grid sm:grid-cols-3 gap-4" autoComplete="off">
        <h2 className="font-bold text-navy sm:col-span-3 flex items-center gap-2"><KeyRound size={18} className="text-sky" />{t('change_password')}</h2>
        <div><label className="label">{t('current_password')}</label><input type="password" className="input" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></div>
        <div><label className="label">{t('new_password')}</label><input type="password" className="input" autoComplete="new-password" required value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></div>
        <div><label className="label">Confirm new password</label><input type="password" className="input" autoComplete="new-password" required value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></div>
        <div className="sm:col-span-3"><button className="btn-primary" disabled={busy === 'pw'}>{busy === 'pw' ? '…' : t('change_password')}</button></div>
      </form>
      <section className="card p-5">
        <h2 className="font-bold text-navy mb-1 flex items-center gap-2"><MonitorSmartphone size={18} className="text-sky" />{t('sessions')}</h2>
        <p className="text-sm text-ink-soft mb-4">You are signed in on this device. If you used a shared or lost device, sign out everywhere else.</p>
        <div className="flex flex-wrap gap-2"><button className="btn-ghost" onClick={others}>Sign out other devices</button><button className="btn-ghost !text-red-600" onClick={() => setConfirmAll(true)}><LogOut size={16} />Sign out everywhere</button></div>
      </section>
      <section className="card p-5"><h2 className="font-bold text-navy mb-2">{t('notif_prefs')}</h2><NotificationPrefs /></section>
      <ConfirmationModal open={confirmAll} title="Sign out everywhere" message="You will be signed out on every device including this one." confirmLabel="Sign out everywhere" onClose={() => setConfirmAll(false)} onConfirm={everywhere} />
    </div>
  );
}
