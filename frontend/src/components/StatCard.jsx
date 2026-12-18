import { Link } from 'react-router-dom';

export default function StatCard({ icon: Icon, label, value, hint, tone = 'bg-sky-50 text-sky', to, loading }) {
  const body = (
    <div className="card p-4 sm:p-5 flex items-center gap-4 h-full hover:border-sky-200 transition-colors">
      <div className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${tone}`}><Icon size={21} /></div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-ink-soft truncate">{label}</div>
        {loading ? <div className="skeleton h-7 w-16 mt-1" /> : <div className="text-2xl font-extrabold text-navy leading-tight">{value}</div>}
        {hint && !loading && <div className="text-[11px] text-ink-faint truncate">{hint}</div>}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block">{body}</Link> : body;
}
