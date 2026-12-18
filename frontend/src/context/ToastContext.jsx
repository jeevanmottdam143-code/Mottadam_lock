import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const Ctx = createContext(null);
const ICON = { success: CheckCircle2, error: AlertTriangle, info: Info };
const TONE = { success: 'border-emerald-200 text-emerald-800', error: 'border-red-200 text-red-800', info: 'border-sky-200 text-navy' };
const ICON_TONE = { success: 'text-emerald-500', error: 'text-red-500', info: 'text-sky' };

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const dismiss = useCallback((id) => setItems((s) => s.filter((i) => i.id !== id)), []);
  const push = useCallback((kind, message) => {
    const id = Math.random().toString(36).slice(2);
    setItems((s) => [...s.slice(-3), { id, kind, message }]);
    setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 4000);
  }, [dismiss]);
  const api = useMemo(() => ({ success: (m) => push('success', m), error: (m) => push('error', m), info: (m) => push('info', m) }), [push]);
  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="fixed z-[100] right-3 left-3 sm:left-auto sm:w-96 top-3 pt-safe flex flex-col gap-2 pointer-events-none" role="status" aria-live="polite">
        {items.map((i) => { const Icon = ICON[i.kind]; return (
          <div key={i.id} className={`pointer-events-auto flex items-start gap-3 bg-white border rounded-xl shadow-pop px-4 py-3 text-sm font-medium ${TONE[i.kind]}`}>
            <Icon size={18} className={`mt-0.5 shrink-0 ${ICON_TONE[i.kind]}`} /><span className="flex-1">{i.message}</span>
            <button onClick={() => dismiss(i.id)} aria-label="Dismiss" className="text-ink-faint hover:text-ink"><X size={16} /></button>
          </div>); })}
      </div>
    </Ctx.Provider>
  );
}
export const useToast = () => useContext(Ctx);
