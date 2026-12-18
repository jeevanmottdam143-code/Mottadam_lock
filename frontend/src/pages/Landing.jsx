import { Link, Navigate } from 'react-router-dom';
import { ShieldCheck, Lock, Users, CalendarClock, Link2, Smartphone, FolderLock, Languages } from 'lucide-react';
import { Logo, LogoMark } from '../components/Logo.jsx';
import { LanguageSelect } from '../layouts/DashboardLayout.jsx';
import { InstallButton } from '../components/Banners.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLang } from '../context/LangContext.jsx';

const FEATURES = [
  [FolderLock, 'One locker for every important paper', 'Property deeds, Aadhaar and PAN, certificates, bank and insurance papers, organised by category, property or your own folders.'],
  [Lock, 'Private by design', 'Files sit in private storage. They open only through short-lived links created for you after you sign in.'],
  [CalendarClock, 'Never miss a renewal', 'Add an expiry date and get reminders 30, 15, 7 and 1 day before, plus an alert when a document expires.'],
  [Users, 'Family, on your terms', 'Invite relatives and share single documents as view-only or download. Nobody gets your whole locker.'],
  [Link2, 'Links that expire', 'Share a document with a bank or office using a link with an expiry, an optional password and a view limit. Revoke it any time.'],
  [Smartphone, 'Install it like an app', 'Works on Android, iPhone and desktop from the browser. Scan papers with your phone camera.'],
];

export default function Landing() {
  const { t } = useLang();
  const { session, booting } = useAuth();
  if (!booting && session) return <Navigate to="/dashboard" replace />;
  return (
    <div className="min-h-screen bg-white">
      <header className="absolute inset-x-0 top-0 z-20 pt-safe"><div className="max-w-6xl mx-auto px-5 h-20 flex items-center justify-between"><Logo light size={42} /><div className="flex items-center gap-2 sm:gap-3"><LanguageSelect compact /><Link to="/login" className="btn bg-white/10 text-white hover:bg-white/20 hidden sm:inline-flex">{t('login')}</Link><Link to="/register" className="btn bg-white text-navy hover:bg-sky-50">{t('register')}</Link></div></div></header>
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy to-navy-700 text-white">
        <div className="absolute -right-24 top-10 w-[480px] h-[480px] rounded-full bg-sky/20 blur-3xl" /><div className="absolute -left-24 bottom-0 w-80 h-80 rounded-full bg-cyanx/10 blur-3xl" />
        <div className="relative max-w-6xl mx-auto px-5 pt-36 pb-24 grid lg:grid-cols-[1.15fr_.85fr] gap-12 items-center">
          <div>
            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold leading-[1.08] tracking-tight">Your Documents.<br />Your Security.<br />Your Control.</h1>
            <p className="mt-6 text-lg text-sky-100 max-w-xl leading-relaxed">Mottadams Lock keeps your family’s land papers, identity cards, certificates and financial records in one private place you can open from any phone or computer.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link to="/register" className="btn-sky !px-6 !py-3 text-base">Create your locker</Link><Link to="/login" className="btn bg-white/10 text-white hover:bg-white/20 !px-6 !py-3 text-base">{t('login')}</Link><div className="w-44"><InstallButton light className="!py-3" /></div></div>
            <p className="mt-6 text-xs text-sky-200/80 max-w-lg">Mottadams Lock is an independent document-storage service. It is not affiliated with, endorsed by, or integrated with DigiLocker or any government system, and it does not verify documents.</p>
          </div>
          <div className="hidden lg:grid place-items-center"><div className="relative"><LogoMark size={300} className="drop-shadow-2xl" /><div className="absolute -bottom-4 -left-6 card !bg-white/95 text-ink px-4 py-3 flex items-center gap-3"><ShieldCheck className="text-emerald-500" /><div><div className="text-sm font-bold text-navy">Private storage</div><div className="text-xs text-ink-soft">Signed, expiring file access</div></div></div></div></div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-5 py-20">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-navy max-w-2xl">Built for the papers you cannot afford to lose</h2>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{FEATURES.map(([Icon, title, text]) => <div key={title} className="card p-6"><div className="w-11 h-11 rounded-xl bg-sky-50 text-sky grid place-items-center mb-4"><Icon size={21} /></div><h3 className="font-bold text-navy">{title}</h3><p className="text-sm text-ink-soft mt-2 leading-relaxed">{text}</p></div>)}</div>
        <div className="mt-10 card p-6 flex flex-wrap items-center gap-4 bg-mist"><Languages className="text-sky" /><p className="text-sm text-ink-soft flex-1 min-w-[240px]"><b className="text-navy">English and తెలుగు.</b> Switch language at any time from the top bar.</p><Link to="/register" className="btn-primary">Get started</Link></div>
      </section>
      <footer className="border-t border-line"><div className="max-w-6xl mx-auto px-5 py-8 flex flex-wrap items-center justify-between gap-4"><Logo size={34} /><div className="flex gap-5 text-sm font-semibold text-ink-soft"><Link to="/privacy" className="hover:text-navy">Privacy policy</Link><Link to="/terms" className="hover:text-navy">Terms and conditions</Link></div></div></footer>
    </div>
  );
}
