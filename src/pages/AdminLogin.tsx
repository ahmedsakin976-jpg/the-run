import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "@/components/admin/AdminAuth";
import { supabase } from "@/integrations/supabase/client";
import "@/components/admin/admin.css";

export default function AdminLogin() {
  const { session, loading } = useAdminAuth();
  const location = useLocation();
  const unauthorized = Boolean((location.state as { unauthorized?: boolean } | null)?.unauthorized);

  if (loading) return <div className="admin-auth-loading"><span /> Checking session</div>;
  if (session?.user.email?.toLowerCase() === "mdshahariyar8@gmail.com") return <Navigate to="/admin" replace />;

  return <main className="admin-login-page">
    <div className="login-grid" aria-hidden="true" />
    <section className="login-card">
      <Link className="admin-brand" to="/" aria-label="Return to portfolio"><span className="brand-mark"><b>B</b><i>0</i><em>1</em></span><span className="brand-copy">BINARY<span>ADMIN CONSOLE</span></span></Link>
      <div className="login-overline"><span /> PRIVATE ACCESS / 01</div>
      <h1>Welcome<br /><em>back.</em></h1>
      <p className="login-intro">Sign in with the administrator account to manage the portfolio.</p>
      {unauthorized && <div className="admin-error" role="alert">This account is not authorized for the admin console. Use the approved administrator email.</div>}
      <div className="auth-ui-wrap">
        <Auth
          supabaseClient={supabase}
          view="sign_in"
          redirectTo={new URL("/admin", window.location.origin).href}
          providers={[]}
          showLinks={false}
          appearance={{
            theme: ThemeSupa,
            variables: { default: { colors: { brand: "#19d5f2", brandAccent: "#377bff", inputBackground: "#101c2a", inputText: "#edf6ff", inputBorder: "#26384b", inputLabelText: "#aebdcd", messageText: "#f2f7fc" } } },
            className: { button: "auth-submit", input: "auth-input", label: "auth-label" },
          }}
          theme="dark"
        />
      </div>
      <Link className="login-back" to="/">← Return to the public portfolio</Link>
    </section>
    <div className="login-index">B / 0 / 1 <span>NETROKONA · BANGLADESH</span></div>
  </main>;
}

