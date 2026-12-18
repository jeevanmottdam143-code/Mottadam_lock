import { useNavigate } from 'react-router-dom';
import { UploadCloud } from 'lucide-react';
import { UploadPanel } from '../components/UploadModal.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useLang } from '../context/LangContext.jsx';

export default function UploadPage() {
  const { t } = useLang();
  const nav = useNavigate();
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <PageHeader icon={UploadCloud} title={t('nav_upload')} subtitle="Files go straight into private storage. Only you can open them." />
      <div className="card p-5"><UploadPanel onDone={() => setTimeout(() => nav('/documents'), 900)} /></div>
    </div>
  );
}
