import { Star } from 'lucide-react';
import { FileBadge, ExpiryChip, DocMenu } from './DocParts.jsx';
import { formatBytes, formatDate } from '../utils/format.js';
import { useLang } from '../context/LangContext.jsx';

export default function DocumentTable({ docs, view = 'active', onAction }) {
  const { t, lang } = useLang();
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[720px]">
        <thead className="border-b border-line bg-mist/60"><tr>
          <th className="th">{t('title')}</th><th className="th">{t('category')}</th><th className="th">{t('format')}</th><th className="th">{t('size')}</th><th className="th">{t('uploaded')}</th><th className="th">{t('modified')}</th><th className="th w-10" />
        </tr></thead>
        <tbody className="divide-y divide-line">
          {docs.map((d) => (
            <tr key={d.id} className="hover:bg-mist/50 cursor-pointer" onClick={() => onAction(view === 'trash' ? 'noop' : 'preview', d)}>
              <td className="td"><div className="flex items-center gap-3 min-w-0"><FileBadge ext={d.file_ext} size={36} /><div className="min-w-0"><div className="font-semibold text-navy truncate max-w-[260px] flex items-center gap-1.5">{d.title}{d.is_favourite && <Star size={12} className="fill-amber-400 text-amber-400" />}</div><div className="flex gap-1.5 mt-0.5"><ExpiryChip date={d.expiry_date} /></div></div></div></td>
              <td className="td text-ink-soft">{d.category?.name || '-'}</td>
              <td className="td uppercase text-xs font-semibold text-ink-soft">{d.file_ext}</td>
              <td className="td text-ink-soft whitespace-nowrap">{formatBytes(d.size_bytes)}</td>
              <td className="td text-ink-soft whitespace-nowrap">{formatDate(d.created_at, lang)}</td>
              <td className="td text-ink-soft whitespace-nowrap">{formatDate(d.updated_at, lang)}</td>
              <td className="td"><DocMenu doc={d} view={view} onAction={onAction} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
