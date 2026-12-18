import { Link } from 'react-router-dom';
import { Logo, LogoMark } from '../components/Logo.jsx';
import { LanguageSelect } from './DashboardLayout.jsx';
import { ShieldCheck, Lock, KeyRound } from 'lucide-react';

export default function AuthShell({ title, subtitle, children, footer, admin }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-navy-950 via-navy to-navy-700 text-white p-12 relative overflow-hidden">
        <div className="absolute -right-20 -bottom-20 w-96 h-96 rounded-full bg-sky/20 blur-3xl" />
        <Link to="/"><Logo light size={44} /></Link>
        <div className="relative"><LogoMark size={120} className="mb-8" /><h2 className="text-4xl font-extrabold leading-tight">Your Documents.<br />Your Security.<br />Your Control.</h2>
          <ul className="mt-8 space-y-3 text-sky-100 text-sm">{[[ShieldCheck, 'Private storage. No public file links.'], [Lock, 'Every account has its own separate locker.'], [KeyRound, admin ? 'Administrators cannot open user documents.' : 'You decide exactly who sees what.']].map(([I, l]) => <li key={l} className="flex items-center gap-3"><I size={18} className="text-cyanx" />{l}</li>)}</ul></div>
        <p className="relative text-xs text-sky-200/70">Independent service. Not affiliated with DigiLocker or any government body.</p>
      </aside>
      <main className="flex flex-col bg-mist pt-safe">
        <div className="flex items-center justify-between px-5 h-16"><Link to="/" className="lg:hidden"><Logo size={36} /></Link><span className="hidden lg:block" /><LanguageSelect compact /></div>
        <div className="flex-1 grid place-items-center px-5 pb-10"><div className="w-full max-w-md"><h1 className="text-2xl font-extrabold text-navy">{title}</h1>{subtitle && <p className="text-sm text-ink-soft mt-1.5">{subtitle}</p>}<div className="card p-6 mt-6">{children}</div>{footer && <div className="text-sm text-ink-soft text-center mt-5">{footer}</div>}</div></div>
      </main>
    </div>
  );
}
