import { FolderOpen } from 'lucide-react';

export default function EmptyState({ icon: Icon = FolderOpen, title, hint, action }) {
  return (
    <div className="text-center py-14 px-6">
      <div className="w-14 h-14 rounded-2xl bg-sky-50 text-sky grid place-items-center mx-auto mb-4"><Icon size={26} /></div>
      <h3 className="font-bold text-navy">{title}</h3>
      {hint && <p className="text-sm text-ink-soft mt-1.5 max-w-sm mx-auto">{hint}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
