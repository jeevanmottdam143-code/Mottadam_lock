import { Files, Star } from 'lucide-react';
import DocumentBrowser from '../components/DocumentBrowser.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useLang } from '../context/LangContext.jsx';
import { GROUP_BY_KEY } from '../utils/constants.js';

const SUBTITLE = {
  identity: 'Aadhaar, PAN, Voter ID, Passport and Driving Licence. Add expiry dates to get reminders.',
  education: 'SSC to postgraduate certificates and marksheets. Use “Organise by” to group by institution, year, qualification or course.',
  government: 'Caste, income, residence, birth, EWS and other certificates. Expiry reminders apply where you set a date.',
  financial: 'Bank statements, insurance, loans, tax and financial agreements, kept in private storage.',
  personal: 'Medical reports, agreements and family documents.',
};

export function AllDocuments() {
  const { t } = useLang();
  return <DocumentBrowser allowTrash header={<PageHeader icon={Files} title={t('nav_documents')} subtitle="Everything in your locker" />} />;
}

export function GroupDocuments({ group }) {
  const { t } = useLang();
  const g = GROUP_BY_KEY[group];
  return <DocumentBrowser key={group} group={group} organise={group === 'education'} header={<PageHeader icon={g.icon} tone={g.tone} title={t(`nav_${group}`)} subtitle={SUBTITLE[group]} />} />;
}

export function Favourites() {
  const { t } = useLang();
  return <DocumentBrowser fixed={{ favourite: '1' }} canUpload={false} emptyHint="Tap the ⋮ menu on any document and choose Favourite to pin it here." header={<PageHeader icon={Star} tone="bg-amber-50 text-amber-500" title={t('nav_favourites')} subtitle="Your pinned documents" />} />;
}
