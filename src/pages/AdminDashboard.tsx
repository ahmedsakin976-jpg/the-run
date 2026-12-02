import { useMemo, useState } from "react";
import { ArrowUpRight, BookOpen, Boxes, ChartNoAxesCombined, ChevronRight, FileText, GraduationCap, LayoutDashboard, LogOut, Menu, MessageSquare, Settings2, ShieldCheck, UserRound, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useContent } from "@/hooks/useContent";
import { supabase } from "@/integrations/supabase/client";
import { AdminEditor } from "@/components/admin/AdminEditors";
import "@/components/admin/admin.css";

const menu = [
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "skills", label: "Skills", icon: ChartNoAxesCombined },
  { id: "projects", label: "Projects", icon: Boxes },
  { id: "research", label: "Research", icon: BookOpen },
  { id: "competitive", label: "Competitive Programming", icon: LayoutDashboard },
  { id: "teaching", label: "Teaching", icon: GraduationCap },
  { id: "settings", label: "Site Settings", icon: Settings2 },
  { id: "messages", label: "Messages", icon: MessageSquare },
];

export default function AdminDashboard() {
  const [active, setActive] = useState("profile");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { content } = useContent();
  const navigate = useNavigate();
  const selected = menu.find((item) => item.id === active)!;
  const counts = useMemo(() => ({
    profile: content.profile.name,
    skills: `${content.skills.length} skills`,
    projects: `${content.projects.filter((project) => project.visible).length} visible projects`,
    research: `${content.research.metrics.length} research metrics`,
    competitive: `${content.cpTopics.length} topic nodes`,
    teaching: content.teaching.description,
    settings: `${content.siteSettings.section_order.length} sections`,
    messages: "Admin-only inbox",
  }), [content]);

  const logout = async () => {
    await supabase.auth.signOut();
    navigate("/admin/login", { replace: true });
  };
  const selectMenu = (id: string) => { setActive(id); setDrawerOpen(false); };

  return <main className="admin-shell">
    {drawerOpen && <button className="admin-scrim" aria-label="Close admin menu" onClick={() => setDrawerOpen(false)} />}
    <aside className={`admin-sidebar ${drawerOpen ? "drawer-open" : ""}`}>
      <div className="admin-sidebar-head"><Link to="/" className="admin-brand"><span className="brand-mark"><b>B</b><i>0</i><em>1</em></span><span className="brand-copy">BINARY<span>ADMIN CONSOLE</span></span></Link><button className="drawer-close" onClick={() => setDrawerOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
      <div className="sidebar-label">WORKSPACE / 01</div>
      <nav className="admin-nav" aria-label="Admin sections">
        <span className="active-indicator" style={{ "--active-index": menu.findIndex((item) => item.id === active) } as React.CSSProperties} />
        {menu.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => selectMenu(id)} className={`admin-nav-item ${active === id ? "active" : ""}`} aria-current={active === id ? "page" : undefined}><Icon size={17} strokeWidth={1.7} /><span>{label}</span><ChevronRight className="nav-chevron" size={14} /></button>)}
      </nav>
      <div className="sidebar-bottom"><span className="security-mark"><ShieldCheck size={15} /> ADMIN SESSION VERIFIED</span><span className="sidebar-version">BINARY / CONTROL SURFACE</span></div>
    </aside>

    <section className="admin-main">
      <header className="admin-topbar"><div className="admin-top-left"><button className="drawer-toggle" onClick={() => setDrawerOpen(true)} aria-label="Open admin menu"><Menu size={20} /></button><span className="breadcrumb">WORKSPACE <i>/</i> {selected.label.toUpperCase()}</span></div><div className="admin-top-actions"><Link to="/" target="_blank" className="view-site">View site <ArrowUpRight size={14} /></Link><button className="logout-button" onClick={logout}><LogOut size={15} /><span>Logout</span></button></div></header>
      <div className="admin-page-content" key={active}>
        <div className="admin-page-heading"><div><span className="admin-kicker">CONTENT MANAGEMENT / 0{menu.findIndex((item) => item.id === active) + 1}</span><h1>{selected.label}</h1><p>{counts[active as keyof typeof counts]}</p></div><span className="admin-live-badge"><i /> SESSION ACTIVE</span></div>
        <div className="admin-stat-row"><div className="admin-stat-card"><span>ACTIVE SECTION</span><b>{selected.label}</b><small>PORTFOLIO CONTENT</small></div><div className="admin-stat-card"><span>DATA SOURCE</span><b>{content.profile.name}</b><small>SUPABASE / LOCAL FALLBACK</small></div><div className="admin-stat-card"><span>VISIBILITY</span><b>{content.siteSettings.hidden_sections.includes(selected.label) ? "Hidden" : "Published"}</b><small>SET FROM SITE SETTINGS</small></div></div>
        <article className="admin-workspace-card"><div className="workspace-title"><div className="workspace-icon"><selected.icon size={18} /></div><div><span>SELECTED WORKSPACE</span><h2>{selected.label}</h2></div><span className="workspace-code">{active.toUpperCase()} / 0{menu.findIndex((item) => item.id === active) + 1}</span></div>
          <p className="workspace-copy">Manage the content shown in the corresponding portfolio checkpoint. Changes are protected by the administrator email policy and Supabase row-level security.</p>
          <AdminEditor section={active} />
          <div className="workspace-footer"><span>LIVE DATA / SUPABASE</span><span>WRITE ACCESS / ADMIN EMAIL ONLY</span></div>
        </article>
      </div>
    </section>
  </main>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="admin-detail"><span>{label}</span><b>{value || "—"}</b></div>;
}

function DataRows({ rows }: { rows: (string | number)[][] }) {
  return <div className="admin-data-rows">{rows.map((row, index) => <div className="admin-data-row" key={`${row[0]}-${index}`}><span className="row-index">{String(index + 1).padStart(2, "0")}</span>{row.map((value, valueIndex) => <span key={valueIndex}>{value}</span>)}</div>)}</div>;
}

