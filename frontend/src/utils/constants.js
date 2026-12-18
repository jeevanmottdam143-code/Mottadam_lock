import { Building2, Contact, GraduationCap, Landmark, Wallet, UserRound } from 'lucide-react';

export const GROUPS = [
  { key: 'property', path: '/documents/property', icon: Building2, tone: 'bg-sky-50 text-sky', bar: '#2F80ED' },
  { key: 'identity', path: '/documents/identity', icon: Contact, tone: 'bg-indigo-50 text-indigo-600', bar: '#6366F1' },
  { key: 'education', path: '/documents/education', icon: GraduationCap, tone: 'bg-amber-50 text-amber-600', bar: '#F59E0B' },
  { key: 'government', path: '/documents/government', icon: Landmark, tone: 'bg-teal-50 text-teal-600', bar: '#14B8A6' },
  { key: 'financial', path: '/documents/financial', icon: Wallet, tone: 'bg-emerald-50 text-emerald-600', bar: '#10B981' },
  { key: 'personal', path: '/documents/personal', icon: UserRound, tone: 'bg-rose-50 text-rose-600', bar: '#F43F5E' },
];
export const GROUP_BY_KEY = Object.fromEntries(GROUPS.map((g) => [g.key, g]));
export const GROUP_COLORS = { ...Object.fromEntries(GROUPS.map((g) => [g.key, g.bar])), uncategorised: '#94A3B8' };

export const FILE_TYPES = [
  { key: '', label: 'type_all' }, { key: 'pdf', label: 'PDF' }, { key: 'image', label: 'type_images' },
  { key: 'word', label: 'Word' }, { key: 'sheet', label: 'Excel' }, { key: 'slides', label: 'PowerPoint' },
];
export const EXT_TONE = { pdf: 'bg-red-50 text-red-600', jpg: 'bg-violet-50 text-violet-600', jpeg: 'bg-violet-50 text-violet-600', png: 'bg-violet-50 text-violet-600', doc: 'bg-blue-50 text-blue-600', docx: 'bg-blue-50 text-blue-600', xls: 'bg-emerald-50 text-emerald-600', xlsx: 'bg-emerald-50 text-emerald-600', ppt: 'bg-orange-50 text-orange-600', pptx: 'bg-orange-50 text-orange-600' };
export const FAMILY_ROLES = ['spouse', 'parent', 'child', 'sibling', 'relative', 'other'];
export const FAMILY_PERMS = ['view', 'download', 'upload', 'manage'];
