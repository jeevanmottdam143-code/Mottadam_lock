import { AlertTriangle } from 'lucide-react';
import { formatBytes } from '../utils/format.js';

const tone = (p) => (p >= 90 ? 'bg-red-500' : p >= 80 ? 'bg-orange-500' : p >= 70 ? 'bg-amber-400' : 'bg-sky');

export function StorageWarning({ level }) {
  if (!level) return null;
  const msg = { 70: 'You have used 70% of your storage.', 80: 'You have used 80% of your storage. Consider clearing files you no longer need.', 90: 'Storage is almost full (90%+). Uploads may fail soon.', 100: 'Storage is full. Delete files (and empty Trash) before uploading more.' }[level];
  const cls = level >= 90 ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-800 border-amber-200';
  return <div className={`flex items-start gap-2.5 text-sm rounded-xl border px-4 py-3 font-medium ${cls}`}><AlertTriangle size={17} className="mt-0.5 shrink-0" />{msg}</div>;
}

export default function StorageProgress({ used, quota, percent, compact }) {
  const p = Math.min(100, percent ?? (quota ? (used / quota) * 100 : 0));
  return (
    <div>
      <div className="h-2.5 rounded-full bg-sky-50 overflow-hidden" role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-all ${tone(p)}`} style={{ width: `${Math.max(p, used > 0 ? 1.5 : 0)}%` }} />
      </div>
      {!compact && <div className="flex justify-between text-xs mt-2 text-ink-soft"><span><b className="text-ink">{formatBytes(used)}</b> used</span><span>{formatBytes(quota)} total</span></div>}
    </div>
  );
}
