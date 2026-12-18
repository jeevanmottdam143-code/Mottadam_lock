import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, supabaseConfigured } from '../services/supabase.js';
import { api, get, post } from '../services/api.js';
import { useLang } from './LangContext.jsx';

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const { setLang } = useLang();
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [booting, setBooting] = useState(true);
  const [profileError, setProfileError] = useState(null);

  const loadProfile = useCallback(async () => {
    try {
      const me = await get('/me');
      setProfile(me); setProfileError(null);
      if (me.settings?.language) setLang(me.settings.language);
      return me;
    } catch (e) {
      setProfile(null); setProfileError(e);
      return null;
    }
  }, [setLang]);

  useEffect(() => {
    if (!supabaseConfigured) { setBooting(false); return undefined; }
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      if (data.session) await loadProfile();
      setBooting(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_OUT') { setProfile(null); }
      // never await Supabase calls inside this callback; schedule them instead
      if (event === 'SIGNED_IN' && s) setTimeout(() => loadProfile(), 0);
    });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, [loadProfile]);

  const signIn = useCallback(async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (/invalid login/i.test(error.message)) api.post('/auth/failed-login', { email }).catch(() => {});
      throw error;
    }
    const me = await loadProfile();
    post('/auth/event', { event: 'login_success' }).catch(() => {});
    return { session: data.session, profile: me };
  }, [loadProfile]);

  const signOut = useCallback(async () => { await supabase.auth.signOut(); setProfile(null); }, []);

  const value = useMemo(() => ({
    session, user: session?.user || null, profile, booting, profileError, loadProfile, signIn, signOut,
    isAdmin: profile?.role === 'admin' || profile?.role === 'super_admin', isSuperAdmin: profile?.role === 'super_admin',
  }), [session, profile, booting, profileError, loadProfile, signIn, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
