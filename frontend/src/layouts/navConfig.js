import { LayoutDashboard, Files, Building2, Contact, GraduationCap, Landmark, Wallet, UserRound, Folder, Star, Share2, Users, HardDrive, Bell, User, Settings, ShieldCheck, Activity, Flag, UserCog, Database, UploadCloud } from 'lucide-react';

export const USER_NAV = [
  { section: null, items: [
    { to: '/dashboard', key: 'nav_dashboard', icon: LayoutDashboard },
    { to: '/documents', key: 'nav_documents', icon: Files, end: true },
  ] },
  { section: 'Categories', items: [
    { to: '/documents/property', key: 'nav_property', icon: Building2 },
    { to: '/documents/identity', key: 'nav_identity', icon: Contact },
    { to: '/documents/education', key: 'nav_education', icon: GraduationCap },
    { to: '/documents/government', key: 'nav_government', icon: Landmark },
    { to: '/documents/financial', key: 'nav_financial', icon: Wallet },
    { to: '/documents/personal', key: 'nav_personal', icon: UserRound },
  ] },
  { section: 'Organise', items: [
    { to: '/folders', key: 'nav_folders', icon: Folder },
    { to: '/favourites', key: 'nav_favourites', icon: Star },
    { to: '/shared', key: 'nav_shared', icon: Share2 },
    { to: '/family', key: 'nav_family', icon: Users },
  ] },
  { section: 'Account', items: [
    { to: '/storage', key: 'nav_storage', icon: HardDrive },
    { to: '/notifications', key: 'nav_notifications', icon: Bell },
    { to: '/profile', key: 'nav_profile', icon: User },
    { to: '/settings', key: 'nav_settings', icon: Settings },
  ] },
];

export const ADMIN_NAV = [
  { section: null, items: [
    { to: '/admin', key: 'nav_dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/users', key: 'nav_users', icon: UserCog },
    { to: '/admin/security', key: 'nav_security', icon: ShieldCheck },
    { to: '/admin/storage', key: 'nav_admin_storage', icon: Database },
    { to: '/admin/system-health', key: 'nav_system', icon: Activity },
    { to: '/admin/reports', key: 'nav_reports', icon: Flag },
  ] },
];

export const MOBILE_TABS = [
  { to: '/dashboard', key: 'nav_home', icon: LayoutDashboard },
  { to: '/documents', key: 'nav_documents', icon: Files },
  { to: '/upload', key: 'upload', icon: UploadCloud, fab: true },
  { to: '/family', key: 'nav_family', icon: Users },
];
export const ADMIN_TABS = [
  { to: '/admin', key: 'nav_dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', key: 'nav_users', icon: UserCog },
  { to: '/admin/security', key: 'nav_security', icon: ShieldCheck },
  { to: '/admin/system-health', key: 'nav_system', icon: Activity },
];
