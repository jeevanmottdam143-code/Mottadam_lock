import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { useLang } from '../context/LangContext.jsx';

export default function SearchBar({ value = '', onSubmit, onChange, placeholder, className = '', live = false }) {
  const { t } = useLang();
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  useEffect(() => { if (!live || !onChange) return undefined; const id = setTimeout(() => v !== value && onChange(v), 350); return () => clearTimeout(id); }, [v]); // eslint-disable-line
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); (onSubmit || onChange)?.(v.trim()); }} className={`relative ${className}`}>
      <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
      <input className="input pl-10 pr-9" value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder || t('search_placeholder')} aria-label="Search documents" />
      {v && <button type="button" aria-label="Clear search" onClick={() => { setV(''); (onSubmit || onChange)?.(''); }} className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-faint hover:text-ink"><X size={15} /></button>}
    </form>
  );
}
