import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, PanelLeftClose, PanelLeftOpen, LogOut, ChevronDown, X, MoreHorizontal, ShieldCheck, User, Settings as Cog } from 'lucide-react';
import { Logo, LogoMark } from '../components/Logo.jsx';
import SearchBar from '../components/SearchBar.jsx';
import NotificationPanel from '../components/NotificationPanel.jsx';
import { OfflineBanner, UpdateToast, InstallButton } from '../components/Banners.jsx';
import { USER_NAV, ADMIN_NAV, MOBILE_TABS, ADMIN_TABS } from './navConfig.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLang } from '../context/LangContext.jsx';
import { initials } from '../utils/format.js';
import { patch } from '../services/api.js';

export function LanguageSelect({ compact }) {
  const { lang, setLang, t } = useLang();
  const { profile } = useAuth();
  const change = (l) => { setLang(l); if (profile) patch('/settings', { language: l }).catch(() => {}); };
  return (
    <select aria-label={t('language')} value={lang} onChange={(e) => change(e.target.value)} className={`rounded-xl border border-line bg-white text-sm font-semibold text-ink px-2.5 ${compact ? 'py-1.5' : 'py-2'} focus:outline-none focus:ring-2 focus:ring-sky/30`}>
      <option value="en">English</option><option value="te">తెలుగు</option>
    </select>
  );
}

function NavItems({ nav, collapsed, onNavigate }) {
  const { t } = useLang();
  return nav.map((g, i) => (
    <div key={i} className="mb-4">
      {g.section && !collapsed && <div className="px-3 mb-1.5 text-[11px] font-semibold text-sky-200/70">{g.section}</div>}
      {g.section && collapsed && <div className="mx-3 my-2 border-t border-white/10" />}
      <ul className="space-y-0.5">
        {g.items.map(({ to, key, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} onClick={onNavigate} title={collapsed ? t(key) : undefined}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-colors ${collapsed ? 'justify-center' : ''} ${isActive ? 'bg-white text-navy shadow-card' : 'text-sky-100 hover:bg-white/10'}`}>
              <Icon size={19} className="shrink-0" />{!collapsed && <span className="truncate">{t(key)}</span>}
            </NavLink>
          </li>))}
      </ul>
    </div>));
}

export default function DashboardLayout({ admin = false }) {
  const { t } = useLang();
  const { profile, signOut, isAdmin } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('ml_sidebar') === '1');
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => { setDrawer(false); setMenu(false); window.scrollTo(0, 0); }, [loc.pathname]);
  useEffect(() => localStorage.setItem('ml_sidebar', collapsed ? '1' : '0'), [collapsed]);
  const navSet = admin ? ADMIN_NAV : USER_NAV;
  const tabs = admin ? ADMIN_TABS : MOBILE_TABS;
  const first = (profile?.full_name || profile?.email || '').split(/[ @]/)[0];

  const Sidebar = ({ mobile }) => (
    <div className="flex flex-col h-full bg-gradient-to-b from-navy to-navy-950 text-white">
      <div className={`h-16 flex items-center ${collapsed && !mobile ? 'justify-center' : 'px-5 justify-between'} border-b border-white/10 pt-safe`}>
        {collapsed && !mobile ? <LogoMark size={36} /> : <Logo light size={38} />}
        {mobile && <button onClick={() => setDrawer(false)} aria-label="Close menu" className="p-1.5 rounded-lg hover:bg-white/10"><X size={20} /></button>}
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main"><NavItems nav={navSet} collapsed={collapsed && !mobile} onNavigate={() => setDrawer(false)} />
        {isAdmin && !admin && !(collapsed && !mobile) && <Link to="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold text-cyanx hover:bg-white/10"><ShieldCheck size={19} />{t('nav_admin')}</Link>}
        {admin && !(collapsed && !mobile) && <Link to="/dashboard" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold text-sky-100 hover:bg-white/10"><LogoMark size={22} />My locker</Link>}
      </nav>
      <div className="p-3 border-t border-white/10 space-y-2 pb-safe">
        {!(collapsed && !mobile) && <InstallButton light />}
        {!mobile && <button onClick={() => setCollapsed((c) => !c)} className="w-full flex items-center justify-center gap-2 text-xs font-semibold text-sky-200 hover:bg-white/10 rounded-lg py-2" aria-label="Toggle sidebar">{collapsed ? <PanelLeftOpen size={17} /> : <><PanelLeftClose size={17} />Collapse</>}</button>}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      <aside className={`hidden lg:block fixed inset-y-0 left-0 z-40 transition-[width] duration-200 ${collapsed ? 'w-[76px]' : 'w-64'}`}><Sidebar /></aside>
      {drawer && <div className="lg:hidden fixed inset-0 z-[70]"><div className="absolute inset-0 bg-navy-950/60" onClick={() => setDrawer(false)} /><div className="absolute inset-y-0 left-0 w-72 max-w-[85vw] shadow-pop"><Sidebar mobile /></div></div>}

      <div className={`flex-1 min-w-0 flex flex-col transition-[padding] duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
        <OfflineBanner />
        <header className="sticky top-0 z-30 bg-mist/90 backdrop-blur border-b border-line pt-safe">
          <div className="h-16 px-3 sm:px-6 flex items-center gap-2 sm:gap-4">
            <button className="lg:hidden p-2 rounded-xl hover:bg-white" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu size={22} /></button>
            <Link to={admin ? '/admin' : '/dashboard'} className="lg:hidden"><LogoMark size={34} /></Link>
            <div className="hidden md:block flex-1 max-w-xl">{!admin && <SearchBar onSubmit={(q) => nav(`/documents${q ? `?q=${encodeURIComponent(q)}` : ''}`)} />}</div>
            <div className="flex-1 md:hidden" />
            <div className="hidden sm:block"><LanguageSelect compact /></div>
            {!admin && <NotificationPanel />}
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-xl hover:bg-white" aria-haspopup="menu" aria-expanded={menu}>
                {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="w-9 h-9 rounded-xl object-cover" /> : <span className="w-9 h-9 rounded-xl bg-navy text-white text-xs font-bold grid place-items-center">{initials(profile?.full_name || profile?.email)}</span>}
                <span className="hidden md:block text-left leading-tight"><span className="block text-[13px] font-bold text-navy max-w-[130px] truncate">{profile?.full_name || first}</span><span className="block text-[11px] text-ink-faint capitalize">{profile?.role?.replace('_', ' ')}</span></span>
                <ChevronDown size={15} className="hidden md:block text-ink-faint" />
              </button>
              {menu && (<>
                <div className="fixed inset-0 z-40" onClick={() => setMenu(false)} />
                <div className="absolute right-0 top-12 z-50 w-60 card shadow-pop py-2" role="menu">
                  <div className="px-4 py-2 border-b border-line mb-1"><div className="text-sm font-bold text-navy truncate">{profile?.full_name}</div><div className="text-xs text-ink-faint truncate">{profile?.email}</div></div>
                  <Link role="menuitem" to="/profile" className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium hover:bg-mist"><User size={16} />{t('nav_profile')}</Link>
                  <Link role="menuitem" to="/settings" className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium hover:bg-mist"><Cog size={16} />{t('nav_settings')}</Link>
                  <div className="px-4 py-2 sm:hidden"><LanguageSelect compact /></div>
                  <button role="menuitem" onClick={async () => { await signOut(); nav(admin ? '/admin/login' : '/login'); }} className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50"><LogOut size={16} />{t('logout')}</button>
                </div></>)}
            </div>
          </div>
          {!admin && <div className="md:hidden px-3 pb-3"><SearchBar onSubmit={(q) => nav(`/documents${q ? `?q=${encodeURIComponent(q)}` : ''}`)} /></div>}
        </header>

        <main className="flex-1 px-3 sm:px-6 py-5 sm:py-7 pb-28 lg:pb-10 max-w-[1400px] w-full mx-auto"><Outlet /></main>
      </div>

      {/* mobile bottom navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-line pb-safe" aria-label="Mobile">
        <ul className="flex items-end justify-around px-2 pt-1.5">
          {tabs.map(({ to, key, icon: Icon, fab, end }) => (
            <li key={to} className="flex-1">
              <NavLink to={to} end={end} className={({ isActive }) => fab ? 'flex flex-col items-center -mt-6' : `flex flex-col items-center gap-0.5 py-1.5 text-[10.5px] font-semibold ${isActive ? 'text-navy' : 'text-ink-faint'}`}>
                {fab ? <><span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky to-navy text-white grid place-items-center shadow-pop"><Icon size={24} /></span><span className="text-[10.5px] font-semibold text-ink-soft mt-1">{t(key)}</span></> : <><Icon size={21} />{t(key)}</>}
              </NavLink>
            </li>))}
          <li className="flex-1"><button onClick={() => setDrawer(true)} className="w-full flex flex-col items-center gap-0.5 py-1.5 text-[10.5px] font-semibold text-ink-faint"><MoreHorizontal size={21} />{t('nav_more')}</button></li>
        </ul>
      </nav>
      <UpdateToast />
    </div>
  );
}
