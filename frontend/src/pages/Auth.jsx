import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, MailCheck, AlertTriangle } from 'lucide-react';
import AuthShell from '../layouts/AuthShell.jsx';
import { supabase, supabaseConfigured } from '../services/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { validPassword } from './Profile.jsx';

function PasswordInput({ value, onChange, label, autoComplete, id }) {
  const [show, setShow] = useState(false);
  return (
    <div><label className="label" htmlFor={id}>{label}</label>
      <div className="relative"><input id={id} className="input pr-11" type={show ? 'text' : 'password'} required autoComplete={autoComplete} value={value} onChange={onChange} />
        <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></div>
  );
}
const Err = ({ children }) => children ? <div role="alert" className="text-sm bg-red-50 text-red-700 border border-red-200 rounded-xl px-4 py-3">{children}</div> : null;
const NotConfigured = () => !supabaseConfigured ? <div className="mb-4 flex gap-2 text-xs bg-amber-50 text-amber-800 border border-amber-200 rounded-xl px-3.5 py-3"><AlertTriangle size={15} className="shrink-0 mt-0.5" />Supabase is not configured. Copy <code>frontend/.env.example</code> to <code>.env</code> and set your project URL and anon key, then restart.</div> : null;

export function Login({ admin = false }) {
  const { t } = useLang();
  const { signIn, signOut, session, profile, booting } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState(sessionStorage.getItem('ml_notice') || '');
  const [busy, setBusy] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => { sessionStorage.removeItem('ml_notice'); }, []);
  if (!booting && session && profile && !admin) return <Navigate to={loc.state?.from?.pathname || '/dashboard'} replace />;

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true); setUnconfirmed(false);
    try {
      const { profile: me } = await signIn(f.email.trim(), f.password);
      if (admin) {
        if (me?.role !== 'admin' && me?.role !== 'super_admin') { await signOut(); throw new Error('This account does not have administrator access.'); }
        nav('/admin', { replace: true });
      } else nav(loc.state?.from?.pathname || '/dashboard', { replace: true });
    } catch (er) {
      if (/not confirmed/i.test(er.message)) { setUnconfirmed(true); setErr('Please verify your email first. Check your inbox for the confirmation link.'); }
      else if (/invalid login/i.test(er.message)) setErr('Incorrect email or password.');
      else setErr(er.response?.data?.error || er.message);
    } finally { setBusy(false); }
  };
  const resend = async () => { const { error } = await supabase.auth.resend({ type: 'signup', email: f.email.trim() }); if (error) setErr(error.message); else setSent(true); };

  return (
    <AuthShell admin={admin} title={admin ? 'Administrator sign in' : 'Welcome back'} subtitle={admin ? 'Restricted area. Access is logged.' : t('tagline')}
      footer={admin ? <Link to="/login" className="font-semibold text-sky">Back to user sign in</Link> : <>{t('no_account')} <Link to="/register" className="font-bold text-sky">{t('register')}</Link></>}>
      <NotConfigured />
      <form onSubmit={submit} className="space-y-4">
        <Err>{err}</Err>
        {sent && <div className="text-sm bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl px-4 py-3">Confirmation email sent again.</div>}
        <div><label className="label" htmlFor="email">{t('email')}</label><input id="email" className="input" type="email" required autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <PasswordInput id="password" label={t('password')} autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {unconfirmed && <button type="button" onClick={resend} className="text-sm font-semibold text-sky">Resend confirmation email</button>}
        <button className="btn-primary w-full !py-3" disabled={busy || !supabaseConfigured}>{busy ? '…' : t('login')}</button>
        {!admin && <div className="text-center"><Link to="/forgot-password" className="text-sm font-semibold text-sky">{t('forgot_password')}</Link></div>}
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { t } = useLang();
  const [f, setF] = useState({ name: '', email: '', password: '', agree: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    const bad = validPassword(f.password); if (bad) return setErr(bad);
    if (!f.agree) return setErr('Please accept the Terms and Privacy Policy to continue.');
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({ email: f.email.trim(), password: f.password, options: { data: { full_name: f.name.trim() }, emailRedirectTo: `${window.location.origin}/login` } });
    setBusy(false);
    if (error) return setErr(error.message);
    if (data.user && data.user.identities?.length === 0) return setErr('An account with this email already exists. Try signing in.');
    setDone(true);
  };
  if (done) return (
    <AuthShell title="Check your email" subtitle="One more step">
      <div className="text-center py-4"><div className="w-14 h-14 rounded-2xl bg-sky-50 text-sky grid place-items-center mx-auto mb-4"><MailCheck size={28} /></div><p className="text-sm text-ink-soft leading-relaxed">We sent a confirmation link to <b className="text-navy">{f.email}</b>. Open it to activate your locker, then sign in.</p><Link to="/login" className="btn-primary mt-6">Go to sign in</Link></div>
    </AuthShell>);
  return (
    <AuthShell title="Create your locker" subtitle="Free to start. Your documents stay private." footer={<>{t('have_account')} <Link to="/login" className="font-bold text-sky">{t('login')}</Link></>}>
      <NotConfigured />
      <form onSubmit={submit} className="space-y-4">
        <Err>{err}</Err>
        <div><label className="label" htmlFor="name">{t('full_name')}</label><input id="name" className="input" required maxLength={120} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label" htmlFor="email">{t('email')}</label><input id="email" className="input" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <PasswordInput id="password" label={t('password')} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <p className="text-xs text-ink-faint -mt-2">At least 8 characters with a letter and a number.</p>
        <label className="flex items-start gap-2.5 text-xs text-ink-soft"><input type="checkbox" className="mt-0.5 accent-[#123B75]" checked={f.agree} onChange={(e) => setF({ ...f, agree: e.target.checked })} /><span>I agree to the <Link to="/terms" target="_blank" className="font-semibold text-sky">Terms</Link> and <Link to="/privacy" target="_blank" className="font-semibold text-sky">Privacy Policy</Link>.</span></label>
        <button className="btn-primary w-full !py-3" disabled={busy || !supabaseConfigured}>{busy ? '…' : t('register')}</button>
      </form>
    </AuthShell>
  );
}

export function ForgotPassword() {
  const { t } = useLang();
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ busy: false, sent: false, err: '' });
  const submit = async (e) => {
    e.preventDefault(); setState({ busy: true, sent: false, err: '' });
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setState({ busy: false, sent: !error, err: error?.message || '' });
  };
  return (
    <AuthShell title="Reset your password" subtitle="We will email you a secure reset link." footer={<Link to="/login" className="font-bold text-sky">Back to sign in</Link>}>
      {state.sent ? <div className="text-center py-3"><MailCheck className="mx-auto text-sky mb-3" size={32} /><p className="text-sm text-ink-soft">If an account exists for <b>{email}</b>, a reset link is on its way. The link expires, so use it soon.</p></div>
        : <form onSubmit={submit} className="space-y-4"><Err>{state.err}</Err><div><label className="label" htmlFor="email">{t('email')}</label><input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div><button className="btn-primary w-full !py-3" disabled={state.busy}>{state.busy ? '…' : t('send_reset')}</button></form>}
    </AuthShell>
  );
}

export function ResetPassword() {
  const nav = useNavigate();
  const [ready, setReady] = useState(false);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY' || ev === 'SIGNED_IN') setReady(true); });
    supabase.auth.getSession().then(({ data: d }) => d.session && setReady(true));
    return () => data.subscription.unsubscribe();
  }, []);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    const bad = validPassword(pw); if (bad) return setErr(bad);
    if (pw !== pw2) return setErr('The passwords do not match.');
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) return setErr(error.message);
    setOk(true); await supabase.auth.signOut(); setTimeout(() => nav('/login'), 1800);
  };
  return (
    <AuthShell title="Choose a new password" subtitle="Use a strong password you do not use elsewhere.">
      {ok ? <p className="text-sm text-emerald-700 text-center py-3">Password updated. Redirecting to sign in…</p>
        : !ready ? <p className="text-sm text-ink-soft text-center py-3">Open this page from the reset link in your email. If the link expired, <Link to="/forgot-password" className="font-semibold text-sky">request a new one</Link>.</p>
        : <form onSubmit={submit} className="space-y-4"><Err>{err}</Err><PasswordInput id="pw" label="New password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /><PasswordInput id="pw2" label="Confirm new password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /><button className="btn-primary w-full !py-3">Update password</button></form>}
    </AuthShell>
  );
}
