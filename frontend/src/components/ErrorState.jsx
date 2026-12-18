import { AlertTriangle } from 'lucide-react';
import { useLang } from '../context/LangContext.jsx';

export default function ErrorState({ message, onRetry }) {
  const { t } = useLang();
  return (
    <div className="card text-center py-12 px-6 border-red-100">
      <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 grid place-items-center mx-auto mb-3"><AlertTriangle size={24} /></div>
      <h3 className="font-bold text-navy">{t('error_title')}</h3>
      <p className="text-sm text-ink-soft mt-1.5 max-w-md mx-auto">{message}</p>
      {onRetry && <button className="btn-primary mt-5" onClick={() => onRetry()}>{t('retry')}</button>}
    </div>
  );
}
