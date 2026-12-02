import { createContext, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const ADMIN_EMAIL = "mdshahariyar8@gmail.com";
type AuthState = { session: Session | null; loading: boolean };
const AuthContext = createContext<AuthState>({ session: null, loading: true });

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true });
  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setState({ session: data.session, loading: false });
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({ session, loading: false });
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAdminAuth() {
  return useContext(AuthContext);
}

export function RequireAdmin() {
  const { session, loading } = useAdminAuth();
  const location = useLocation();
  const [checked, setChecked] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);
  useEffect(() => {
    if (loading) return;
    if (session && session.user.email?.toLowerCase() !== ADMIN_EMAIL) {
      setUnauthorized(true);
      supabase.auth.signOut().finally(() => setChecked(true));
    } else setChecked(true);
  }, [session, loading]);

  if (loading || !checked) return <div className="admin-auth-loading"><span /> Checking admin access</div>;
  if (!session) return <Navigate to="/admin/login" replace state={{ from: location.pathname, unauthorized }} />;
  if (session.user.email?.toLowerCase() !== ADMIN_EMAIL) return <Navigate to="/admin/login" replace state={{ unauthorized: true }} />;
  return <Outlet />;
}

export { ADMIN_EMAIL };

