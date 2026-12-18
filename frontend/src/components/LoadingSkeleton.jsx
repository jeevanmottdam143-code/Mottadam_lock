export function Skeleton({ className = '' }) { return <div className={`skeleton ${className}`} />; }

export default function LoadingSkeleton({ variant = 'cards', count = 6 }) {
  if (variant === 'rows') return <div className="card divide-y divide-line">{Array.from({ length: count }).map((_, i) => <div key={i} className="p-4 flex gap-4 items-center"><Skeleton className="w-10 h-10" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/5" /></div></div>)}</div>;
  return <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{Array.from({ length: count }).map((_, i) => <div key={i} className="card p-4 space-y-3"><div className="flex gap-3"><Skeleton className="w-11 h-11" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /></div></div><Skeleton className="h-3 w-full" /></div>)}</div>;
}
