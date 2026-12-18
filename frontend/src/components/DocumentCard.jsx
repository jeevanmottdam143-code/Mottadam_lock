import { Star } from 'lucide-react';
import { FileBadge, ExpiryChip, DocMenu } from './DocParts.jsx';
import { formatBytes, formatDate } from '../utils/format.js';
import { useLang } from '../context/LangContext.jsx';

export default function DocumentCard({ doc, view = 'active', onAction, onOpen, compact }) {
  const { lang } = useLang();
  return (
    <div className="card p-4 hover:border-sky-200 hover:shadow-pop transition-shadow cursor-pointer group" onClick={() => (onOpen ? onOpen(doc) : onAction?.(view === 'trash' ? 'noop' : 'preview', doc))}>
      <div className="flex items-start gap-3">
        <FileBadge ext={doc.file_ext} />
        <div className="min-w-0 flex-1">
          <div className="font-bold text-sm text-navy truncate flex items-center gap-1.5">{doc.title}{doc.is_favourite && <Star size={13} className="fill-amber-400 text-amber-400 shrink-0" />}</div>
          <div className="text-xs text-ink-soft truncate mt-0.5">{doc.category?.name || 'No category'}</div>
        </div>
        {onAction && <DocMenu doc={doc} view={view} onAction={onAction} />}
      </div>
      {!compact && (
        <div className="flex items-center justify-between mt-4 text-[11px] text-ink-faint">
          <span className="uppercase font-semibold tracking-wide">{doc.file_ext} · {formatBytes(doc.size_bytes)}</span>
          <span className="flex items-center gap-2"><ExpiryChip date={doc.expiry_date} />{formatDate(doc.created_at, lang)}</span>
        </div>
      )}
    </div>
  );
}
