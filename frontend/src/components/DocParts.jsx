import { useEffect, useRef, useState } from 'react';
import { FileText, FileImage, FileSpreadsheet, Presentation, File as FileIcon, MoreVertical, Eye, Download, Star, Pencil, SlidersHorizontal, Share2, Trash2, RotateCcw, XCircle } from 'lucide-react';
import { EXT_TONE } from '../utils/constants.js';
import { daysUntil } from '../utils/format.js';
import { useLang } from '../context/LangContext.jsx';

export function FileBadge({ ext, size = 44 }) {
  const Icon = ['jpg', 'jpeg', 'png'].includes(ext) ? FileImage : ['xls', 'xlsx'].includes(ext) ? FileSpreadsheet : ['ppt', 'pptx'].includes(ext) ? Presentation : ['pdf', 'doc', 'docx'].includes(ext) ? FileText : FileIcon;
  return <div style={{ width: size, height: size }} className={`rounded-xl grid place-items-center shrink-0 ${EXT_TONE[ext] || 'bg-slate-100 text-slate-600'}`}><Icon size={size * 0.5} /></div>;
}

export function ExpiryChip({ date }) {
  const { t } = useLang();
  const d = daysUntil(date);
  if (d === null) return null;
  if (d < 0) return <span className="chip bg-red-50 text-red-600">{t('expired')}</span>;
  if (d <= 30) return <span className={`chip ${d <= 7 ? 'bg-orange-50 text-orange-600' : 'bg-amber-50 text-amber-700'}`}>{d === 0 ? t('today') : `${d} ${t('days')}`}</span>;
  return null;
}

export function DocMenu({ doc, view, onAction }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h); document.addEventListener('touchstart', h);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('touchstart', h); };
  }, [open]);
  const items = view === 'trash'
    ? [['restore', RotateCcw, t('restore')], ['destroy', XCircle, t('delete_forever'), true]]
    : [['preview', Eye, t('preview')], ['download', Download, t('download')], ['favourite', Star, doc.is_favourite ? t('unfavourite') : t('favourite')], ['rename', Pencil, t('rename')], ['edit', SlidersHorizontal, t('edit')], ['share', Share2, t('share')], ['trash', Trash2, t('move_to_trash'), true]];
  return (
    <div className="relative" ref={ref}>
      <button aria-label="Document actions" aria-haspopup="menu" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }} className="p-1.5 rounded-lg text-ink-soft hover:bg-mist"><MoreVertical size={18} /></button>
      {open && (
        <div role="menu" className="absolute right-0 top-9 z-30 w-52 bg-white border border-line rounded-xl shadow-pop py-1.5">
          {items.map(([key, Icon, label, danger]) => (
            <button key={key} role="menuitem" onClick={(e) => { e.stopPropagation(); setOpen(false); onAction(key, doc); }} className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-sm font-medium hover:bg-mist ${danger ? 'text-red-600' : 'text-ink'}`}><Icon size={16} />{label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
