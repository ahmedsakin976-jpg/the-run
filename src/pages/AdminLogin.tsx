import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAdminAuth } from "@/components/admin/AdminAuth";
import { supabase } from "@/integrations/supabase/client";
import "@/components/admin/admin.css";

export default function AdminLogin() {
  const { session, loading } = useAdminAuth();
  const location = useLocation();
  const unauthorized = Boolean((location.state as { unauthorized?: boolean } | null)?.unauthorized);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <div className="admin-auth-loading"><span /> Checking session</div>;
  if (session?.user.email?.toLowerCase() === "mdshahariyar8@gmail.com") return <Navigate to="/admin" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
    } catch (err: any) {
      setError(err.message || "Sign in failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return <main className="admin-login-page">
    <div className="login-grid" aria-hidden="true" />
    <section className="login-card">
      <Link className="admin-brand" to="/" aria-label="Return to portfolio"><span className="brand-mark"><b>B</b><i>0</i><em>1</em></span><span className="brand-copy">BINARY<span>ADMIN CONSOLE</span></span></Link>
      <div className="login-overline"><span /> PRIVATE ACCESS / 01</div>
      <h1>Welcome<br /><em>back.</em></h1>
      <p className="login-intro">Sign in with the administrator account to manage the portfolio.</p>
      {unauthorized && <div className="admin-error" role="alert">This account is not authorized for the admin console. Use the approved administrator email.</div>}
      {error && <div className="admin-error" role="alert">{error}</div>}
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="auth-field">
          <label className="auth-label">Email address</label>
          <input className="auth-input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@example.com" />
        </div>
        <div className="auth-field">
          <label className="auth-label">Password</label>
          <input className="auth-input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </div>
        <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"}</button>
      </form>
      <Link className="login-back" to="/">← Return to the public portfolio</Link>
    </section>
    <div className="login-index">B / 0 / 1 <span>NETROKONA · BANGLADESH</span></div>
  </main>;
}
