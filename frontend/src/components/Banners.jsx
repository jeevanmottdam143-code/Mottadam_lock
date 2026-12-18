import { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, Download, X, Share, Plus } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useInstall, useOnline } from '../hooks/usePWA.js';
import { useLang } from '../context/LangContext.jsx';
import Modal from './Modal.jsx';

export function OfflineBanner() {
  const { t } = useLang();
  const online = useOnline();
  const [showBack, setShowBack] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);
  useEffect(() => { if (!online) setWasOffline(true); else if (wasOffline) { setShowBack(true); const id = setTimeout(() => setShowBack(false), 3000); return () => clearTimeout(id); } return undefined; }, [online]); // eslint-disable-line
  if (online && !showBack) return null;
  return <div role="status" className={`text-center text-xs font-semibold py-2 px-4 pt-safe ${online ? 'bg-emerald-600 text-white' : 'bg-amber-400 text-navy-950'}`}>{!online && <WifiOff size={13} className="inline mr-1.5 -mt-0.5" />}{online ? t('online') : t('offline')}</div>;
}

export function UpdateToast() {
  const { t } = useLang();
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) { if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000); },
  });
  if (!needRefresh) return null;
  return (
    <div className="fixed z-[90] bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 bg-navy text-white rounded-2xl shadow-pop px-4 py-3 flex items-center gap-3 text-sm font-semibold">
      <RefreshCw size={17} />{t('update_available')}
      <button className="btn-sky btn-sm" onClick={() => updateServiceWorker(true)}>{t('reload')}</button>
      <button aria-label="Dismiss" onClick={() => setNeedRefresh(false)} className="text-white/70"><X size={16} /></button>
    </div>
  );
}

export function InstallButton({ className = '', light }) {
  const { t } = useLang();
  const { installed, canPrompt, iosHint, install } = useInstall();
  const [ios, setIos] = useState(false);
  if (installed || (!canPrompt && !iosHint)) return null;
  return (
    <>
      <button className={`${light ? 'btn bg-white/10 text-white hover:bg-white/20' : 'btn-ghost'} btn-sm w-full ${className}`} onClick={() => (canPrompt ? install() : setIos(true))}><Download size={15} />{t('install_app')}</button>
      <Modal open={ios} onClose={() => setIos(false)} title="Install on iPhone or iPad">
        <ol className="space-y-3 text-sm text-ink">
          <li className="flex gap-3 items-start"><span className="w-6 h-6 rounded-full bg-sky-50 text-sky font-bold grid place-items-center shrink-0">1</span><span>Open this page in <b>Safari</b> and tap the <Share size={15} className="inline -mt-1" /> Share button.</span></li>
          <li className="flex gap-3 items-start"><span className="w-6 h-6 rounded-full bg-sky-50 text-sky font-bold grid place-items-center shrink-0">2</span><span>Choose <b>Add to Home Screen</b> <Plus size={14} className="inline -mt-1" />.</span></li>
          <li className="flex gap-3 items-start"><span className="w-6 h-6 rounded-full bg-sky-50 text-sky font-bold grid place-items-center shrink-0">3</span><span>Tap <b>Add</b>. Mottadams Lock now opens like a normal app.</span></li>
        </ol>
      </Modal>
    </>
  );
}
