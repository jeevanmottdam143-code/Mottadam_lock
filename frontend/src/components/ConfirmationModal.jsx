import { useState } from 'react';
import Modal from './Modal.jsx';
import { useLang } from '../context/LangContext.jsx';

export default function ConfirmationModal({ open, title, message, confirmLabel, danger = true, onConfirm, onClose }) {
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } };
  return (
    <Modal open={open} onClose={busy ? undefined : onClose} title={title}
      footer={<><button className="btn-ghost" onClick={onClose} disabled={busy}>{t('cancel')}</button><button className={danger ? 'btn-danger' : 'btn-primary'} onClick={go} disabled={busy}>{busy ? '…' : confirmLabel || t('confirm')}</button></>}>
      <p className="text-sm text-ink-soft leading-relaxed">{message}</p>
    </Modal>
  );
}
