import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { en, te } from '../utils/i18n.js';

const Ctx = createContext(null);
const dicts = { en, te };

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(() => localStorage.getItem('ml_lang') || (navigator.language?.startsWith('te') ? 'te' : 'en'));
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = useCallback((l) => { localStorage.setItem('ml_lang', l); setLangState(l); }, []);
  const t = useCallback((key, fallback) => dicts[lang]?.[key] ?? en[key] ?? fallback ?? key, [lang]);
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
