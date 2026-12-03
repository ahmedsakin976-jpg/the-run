import ProfilePhotoUpload from "./ProfilePhotoUpload";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Check, ImagePlus, Pencil, Plus, Save, Trash2, Upload } from "lucide-react";
import { z, type ZodTypeAny } from "zod";
import { toast } from "sonner";
import { defaultContent } from "@/data/defaultContent.js";
import { supabase } from "@/integrations/supabase/client";
import "@/components/admin/admin-editors.css";

type Row = Record<string, any>;
const isPersisted = (row: Row) => typeof row.id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(row.id);
type Field = { name: string; label: string; type?: "text" | "textarea" | "number" | "checkbox" | "list" | "url" | "color" | "date"; required?: boolean };

const uuidSchema = z.string().uuid().optional();
const schemas: Record<string, z.ZodObject<any>> = {
  skills: z.object({ name: z.string().trim().min(1, "Enter a skill name"), level: z.preprocess((value) => value === "" || value === null ? null : Number(value), z.number().int().min(1).max(5).nullable()), exploring: z.boolean(), visible: z.boolean() }),
  projects: z.object({ title: z.string().trim().min(1, "Enter a project title"), description: z.string().trim().min(1), stack: z.array(z.string().min(1)).min(1, "Add at least one technology"), github_url: z.union([z.string().url(), z.literal("")]).nullable(), demo_url: z.union([z.string().url(), z.literal("")]).nullable(), status: z.string().trim().min(1), image_url: z.union([z.string().url(), z.literal("")]).nullable(), visible: z.boolean() }),
  research_metrics: z.object({ label: z.string().trim().min(1), standard_value: z.coerce.number().min(0).max(100), weighted_value: z.coerce.number().min(0).max(100) }),
  cp_topics: z.object({ topic: z.string().trim().min(1), solved_count: z.preprocess((value) => value === "" || value === null ? null : Number(value), z.number().int().min(0).nullable()), best_problem: z.string().trim().nullable() }),
  think_cards: z.object({ problem_name: z.string().trim().min(1), topic: z.string().trim().min(1), approach: z.string().trim().min(1), insight: z.string().trim().min(1), complexity: z.string().trim().min(1), bug_fixed: z.string().trim().min(1) }),
  heatmap_days: z.object({ day: z.string().date(), solved: z.boolean(), note: z.string().nullable() }),
};

const listFields: Record<string, Field[]> = {
  skills: [{ name: "name", label: "Skill name", required: true }, { name: "level", label: "Level (1–5)", type: "number" }, { name: "exploring", label: "Currently exploring", type: "checkbox" }, { name: "visible", label: "Visible on site", type: "checkbox" }],
  projects: [{ name: "title", label: "Title", required: true }, { name: "description", label: "Description", type: "textarea", required: true }, { name: "stack", label: "Stack (comma-separated)", type: "list", required: true }, { name: "github_url", label: "GitHub URL", type: "url" }, { name: "demo_url", label: "Live demo URL", type: "url" }, { name: "status", label: "Status", required: true }, { name: "image_url", label: "Image URL", type: "url" }, { name: "visible", label: "Visible on site", type: "checkbox" }],
  research_metrics: [{ name: "label", label: "Metric", required: true }, { name: "standard_value", label: "Standard CE (%)", type: "number", required: true }, { name: "weighted_value", label: "Weighted CE (%)", type: "number", required: true }],
  cp_topics: [{ name: "topic", label: "Topic", required: true }, { name: "solved_count", label: "Solved count", type: "number" }, { name: "best_problem", label: "Best problem" }],
  think_cards: [{ name: "problem_name", label: "Problem name", required: true }, { name: "topic", label: "Topic", required: true }, { name: "approach", label: "Approach", type: "textarea", required: true }, { name: "insight", label: "Key insight", type: "textarea", required: true }, { name: "complexity", label: "Complexity", required: true }, { name: "bug_fixed", label: "Bug fixed", type: "textarea", required: true }],
};

const defaults: Record<string, Row[]> = {
  skills: defaultContent.skills,
  projects: defaultContent.projects,
  research_metrics: defaultContent.research.metrics,
  cp_topics: defaultContent.cpTopics,
  think_cards: defaultContent.thinkCards,
};
const labels: Record<string, string> = { skills: "Skills", projects: "Projects", research_metrics: "Research metrics", cp_topics: "Skill topics", think_cards: "How I think cards", heatmap_days: "Heatmap days" };
const templates: Record<string, Row> = {
  skills: { name: "", level: null, exploring: false, visible: true },
  projects: { title: "", description: "", stack: [], github_url: "", demo_url: "", status: "Selected project", image_url: "", visible: true },
  research_metrics: { label: "", standard_value: 0, weighted_value: 0 },
  cp_topics: { topic: "", solved_count: null, best_problem: "" },
  think_cards: { problem_name: "", topic: "", approach: "", insight: "", complexity: "", bug_fixed: "" },
  heatmap_days: { day: new Date().toISOString().slice(0, 10), solved: false, note: "" },
};

export function AdminEditor({ section }: { section: string }) {
  if (section === "profile") return <ProfileEditor />;
  if (section === "skills" || section === "projects") return <ListEditor table={section} />;
  if (section === "research") return <ResearchEditor />;
  if (section === "competitive") return <CompetitiveEditor />;
  if (section === "teaching") return <TeachingEditor />;
  if (section === "settings") return <SiteSettingsEditor />;
  if (section === "messages") return <MessagesEditor />;
  return null;
}

function useRemoteRow(table: string, fallback: Row) {
  const [value, setValue] = useState<Row>(fallback);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    supabase.from(table).select("*").maybeSingle().then(({ data, error }) => {
      if (!active) return;
      if (error) toast.error(error.message);
      else if (data) setValue(data);
      setLoading(false);
    });
    return () => { active = false; };
  }, [table]);
  return { value, setValue, loading };
}

function useRemoteList(table: string) {
  const [rows, setRows] = useState<Row[]>(defaults[table] ?? []);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const request = table === "heatmap_days" ? supabase.from(table).select("*").order("day") : supabase.from(table).select("*").order("sort_order");
    request.then(({ data, error }) => {
      if (!active) return;
      if (error) toast.error(error.message);
      else if (data?.length) setRows(data);
      setLoading(false);
    });
    return () => { active = false; };
  }, [table]);
  return { rows, setRows, loading };
}

function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return <div className="editor-panel"><div className="editor-panel-head"><div><span>EDITOR / LIVE DATA</span><h3>{title}</h3></div>{note && <small>{note}</small>}</div>{children}</div>;
}

function Fields({ fields, values, errors, onChange }: { fields: Field[]; values: Row; errors: Row; onChange: (name: string, value: any) => void }) {
  return <div className="editor-form-grid">{fields.map((field) => { const displayed = field.type === "list" && Array.isArray(values[field.name]) ? values[field.name].join(", ") : values[field.name] ?? ""; return <label key={field.name} className={`editor-field ${field.type === "textarea" ? "wide" : ""} ${field.type === "checkbox" ? "check-field" : ""}`}>
    {field.type === "checkbox" ? <><input type="checkbox" checked={Boolean(values[field.name])} onChange={(event) => onChange(field.name, event.target.checked)} /><span>{field.label}</span></> : <><span className="field-label">{field.label}</span>{field.type === "textarea" ? <textarea value={displayed} onChange={(event) => onChange(field.name, event.target.value)} rows={3} /> : <input type={field.type === "number" ? "number" : field.type === "url" ? "url" : field.type === "date" ? "date" : "text"} min={field.name === "level" ? 1 : undefined} max={field.name === "level" ? 5 : field.name.includes("value") ? 100 : undefined} value={displayed} onChange={(event) => onChange(field.name, field.type === "number" ? (event.target.value === "" ? null : Number(event.target.value)) : event.target.value)} />}</>}
    {errors[field.name] && <small className="field-error">{errors[field.name]}</small>}
  </label>;})}</div>;
}

function ListEditor({ table, onRowsChange }: { table: string; onRowsChange?: (rows: Row[]) => void }) {
  const { rows, setRows, loading } = useRemoteList(table);
  useEffect(() => { onRowsChange?.(rows); }, [rows, onRowsChange]);
  const [editing, setEditing] = useState<Row | null>(null);
  const [values, setValues] = useState<Row>({});
  const [errors, setErrors] = useState<Row>({});
  const [saving, setSaving] = useState(false);
  const fields = listFields[table];
  const start = (row?: Row) => { setEditing(row ?? null); setValues(row ? { ...row, stack: Array.isArray(row.stack) ? row.stack.join(", ") : row.stack } : { ...templates[table] }); setErrors({}); };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = { ...values };
    fields.forEach((field) => {
      if (field.type === "list") normalized[field.name] = String(values[field.name] ?? "").split(",").map((item: string) => item.trim()).filter(Boolean);
      if ((field.type === "url" || field.name === "best_problem" || field.name === "note") && normalized[field.name] === "") normalized[field.name] = null;
    });
    const parsed = schemas[table].safeParse(normalized);
    if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]))); return; }
    setSaving(true);
    try {
      const replaceAt = editing ? rows.findIndex((item) => item.id === editing.id) : -1;
      const next: Row[] = replaceAt >= 0 ? rows.map((item, index) => index === replaceAt ? { ...parsed.data, id: editing.id, sort_order: index } : item) : [...rows, { ...parsed.data, sort_order: rows.length }];
      if (rows.some((item) => !isPersisted(item)) || (editing && !isPersisted(editing))) {
        const payload = next.map((item, sort_order) => { const { id, ...rest } = item; return { ...rest, ...(isPersisted(item) ? { id } : {}), sort_order }; });
        const { data, error } = await supabase.from(table).upsert(payload).select();
        if (error) throw error;
        setRows((data ?? []).sort((a, b) => a.sort_order - b.sort_order));
      } else {
        const item = replaceAt >= 0 ? next[replaceAt] : next[next.length - 1];
        const payload = { ...item, ...(editing && isPersisted(editing) ? { id: editing.id } : {}) };
        const { data, error } = await supabase.from(table).upsert(payload).select().single();
        if (error) throw error;
        setRows((current) => editing ? current.map((row) => row.id === editing.id ? data : row) : [...current, data]);
      }
      setEditing(null); setValues({}); toast.success("Saved");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to save"); }
    finally { setSaving(false); }
  };
  const persistOrder = async (next: Row[]) => {
    setRows(next);
    const persisted = next.map((row, sort_order) => { const { id, ...rest } = row; return { ...rest, ...(isPersisted(row) ? { id } : {}), sort_order }; });
    const { data, error } = await supabase.from(table).upsert(persisted).select();
    if (error) toast.error(error.message); else { setRows((data ?? []).sort((a, b) => a.sort_order - b.sort_order)); toast.success("Saved"); }
  };
  const remove = async (row: Row) => {
    if (!window.confirm(`Delete “${row.title ?? row.name ?? row.label ?? row.topic ?? row.problem_name}”? This cannot be undone.`)) return;
    const remaining = rows.filter((item) => item.id !== row.id);
    if (isPersisted(row)) {
      const { error } = await supabase.from(table).delete().eq("id", row.id);
      if (error) { toast.error(error.message); return; }
    } else if (rows.some((item) => isPersisted(item))) {
      const payload = remaining.map((item, sort_order) => { const { id, ...rest } = item; return { ...rest, ...(isPersisted(item) ? { id } : {}), sort_order }; });
      const { data, error } = await supabase.from(table).upsert(payload).select();
      if (error) { toast.error(error.message); return; }
      setRows((data ?? []).sort((a, b) => a.sort_order - b.sort_order)); toast.success("Saved"); return;
    }
    setRows(remaining); toast.success("Saved");
  };
  const toggleVisible = async (row: Row) => {
    const updated: Row = { ...row, visible: !row.visible };
    const next: Row[] = rows.map((item) => item.id === row.id ? updated : item);
    if (rows.some((item) => !isPersisted(item))) {
      const payload = next.map((item, sort_order) => { const { id, ...rest } = item; return { ...rest, ...(isPersisted(item) ? { id } : {}), sort_order }; });
      const { data, error } = await supabase.from(table).upsert(payload).select();
      if (error) { toast.error(error.message); return; }
      setRows((data ?? []).sort((a, b) => a.sort_order - b.sort_order)); toast.success("Saved"); return;
    }
    const { error } = await supabase.from(table).upsert(updated);
    if (error) { toast.error(error.message); return; }
    setRows(next); toast.success("Saved");
  };
  return <Panel title={labels[table]} note="Changes publish to the portfolio immediately">
    {loading && <div className="editor-loading">Loading saved rows…</div>}
    <div className="editor-row-list">{rows.map((row, index) => <div className="editor-list-row" key={row.id ?? index}><span className="editor-order">{String(index + 1).padStart(2, "0")}</span><div className="editor-row-copy"><b>{row.title ?? row.name ?? row.label ?? row.topic ?? row.problem_name}</b><small>{table === "skills" ? (row.level == null ? "Not rated" : `Level ${row.level}/5`) : table === "projects" ? row.status : table === "research_metrics" ? `${row.standard_value}% / ${row.weighted_value}%` : table === "cp_topics" ? `${row.solved_count ?? "Not recorded"} solved` : row.topic}</small></div>{(table === "skills" || table === "projects") && <button className={`visibility-toggle ${row.visible ? "on" : ""}`} onClick={() => toggleVisible(row)} type="button">{row.visible ? "VISIBLE" : "HIDDEN"}</button>}<button className="row-icon-button" onClick={() => persistOrder(swap(rows, index, index - 1))} disabled={index === 0} aria-label="Move up"><ArrowUp size={15} /></button><button className="row-icon-button" onClick={() => persistOrder(swap(rows, index, index + 1))} disabled={index === rows.length - 1} aria-label="Move down"><ArrowDown size={15} /></button><button className="row-icon-button" onClick={() => start(row)} aria-label="Edit"><Pencil size={15} /></button><button className="row-icon-button danger" onClick={() => remove(row)} aria-label="Delete"><Trash2 size={15} /></button></div>)}</div>
    <form className="editor-form" onSubmit={save}><h4>{editing ? "Edit item" : `Add ${labels[table].toLowerCase().replace(/s$/, "")}`}</h4><Fields fields={fields} values={values} errors={errors} onChange={(name, value) => setValues((current) => ({ ...current, [name]: value }))} />{table === "projects" && <FileUpload label="Upload project image" accept="image/png,image/jpeg,image/webp" onUploaded={(url) => setValues((current) => ({ ...current, image_url: url }))} />}<div className="editor-form-actions"><button className="admin-primary-button" type="submit" disabled={saving}><Save size={14} />{saving ? "Saving…" : "Save item"}</button><button className="admin-secondary-button" type="button" onClick={() => start()}>New item</button></div></form>
  </Panel>;
}

function swap<T>(array: T[], from: number, to: number) { if (to < 0 || to >= array.length) return array; const next = [...array]; [next[from], next[to]] = [next[to], next[from]]; return next; }

function SingletonForm({ table, fields, initial, schema, title, children }: { table: string; fields: Field[]; initial: Row; schema: ZodTypeAny; title: string; children?: (values: Row, setValues: React.Dispatch<React.SetStateAction<Row>>) => React.ReactNode }) {
  const { value, setValue, loading } = useRemoteRow(table, initial);
  const [values, setValues] = useState<Row>(initial);
  const [errors, setErrors] = useState<Row>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { setValues(value); }, [value]);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const prepared = { ...values };
    fields.filter((field) => field.type === "list").forEach((field) => { prepared[field.name] = String(values[field.name] ?? "").split(",").map((item: string) => item.trim()).filter(Boolean); });
    const parsed = schema.safeParse(prepared);
    if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((issue: z.ZodIssue) => [String(issue.path[0]), issue.message]))); return; }
    setErrors({}); setSaving(true);
    const { data, error } = await supabase.from(table).upsert({ id: true, ...parsed.data }).select().single();
    setSaving(false);
    if (error) toast.error(error.message); else { setValue(data); setValues(data); toast.success("Saved"); }
  };
  return <Panel title={title} note={loading ? "Loading saved values…" : "Edits publish immediately"}><form className="editor-form singleton-form" onSubmit={save}><Fields fields={fields} values={values} errors={errors} onChange={(name, value) => setValues((current) => ({ ...current, [name]: value }))} />{children?.(values, setValues)}<div className="editor-form-actions"><button className="admin-primary-button" type="submit" disabled={saving}><Save size={14} />{saving ? "Saving…" : "Save changes"}</button></div></form></Panel>;
}

const profileSchema = z.object({ photo_alt: z.string().max(300).default(""), name: z.string().trim().min(1), roles: z.array(z.string().min(1)).min(1), bio: z.string().min(1), email: z.string().email(), github_url: z.string().url(), linkedin_url: z.string().url(), codeforces_handle: z.string().trim().min(1), photo_url: z.union([z.string().url(), z.literal("")]).nullable(), resume_url: z.union([z.string().url(), z.literal("")]).nullable() });
function ProfileEditor() {
  const fields: Field[] = [{ name: "name", label: "Full name", required: true }, { name: "roles", label: "Roles (comma-separated)", type: "list", required: true }, { name: "bio", label: "Bio", type: "textarea", required: true }, { name: "email", label: "Email", type: "text", required: true }, { name: "github_url", label: "GitHub URL", type: "url", required: true }, { name: "linkedin_url", label: "LinkedIn URL", type: "url", required: true }, { name: "codeforces_handle", label: "Codeforces handle", required: true }, { name: "photo_url", label: "Photo URL", type: "url" }, { name: "photo_alt", label: "Photo alt text" }, { name: "resume_url", label: "Resume PDF URL", type: "url" }];
  const initial = { ...defaultContent.profile, roles: defaultContent.profile.roles.join(", ") };
  return <SingletonForm table="profile" fields={fields} initial={initial} schema={profileSchema.transform((value) => ({ ...value, roles: value.roles }))} title="Profile">
    {(values, setValues) => <div className="upload-row"><ProfilePhotoUpload url={values.photo_url} onChange={(url) => setValues((current) => ({ ...current, photo_url: url }))} /><FileUpload label="Upload resume PDF" accept="application/pdf" onUploaded={(url) => setValues((current) => ({ ...current, resume_url: url }))} /></div>}
  </SingletonForm>;
}

function ResearchEditor() {
  const [metrics, setMetrics] = useState<Row[]>(defaultContent.research.metrics);
  const fields: Field[] = [{ name: "title", label: "Title", type: "textarea", required: true }, { name: "status_label", label: "Status label", required: true }, { name: "dataset", label: "Dataset", required: true }, { name: "tools", label: "Tools (comma-separated)", type: "list" }, { name: "takeaway", label: "Takeaway", type: "textarea", required: true }];
  const schema = z.object({ title: z.string().trim().min(1), status_label: z.string().trim().min(1), dataset: z.string().trim().min(1), tools: z.array(z.string()), takeaway: z.string().trim().min(1) });
  return <><SingletonForm table="research" fields={fields} initial={{ ...defaultContent.research, tools: defaultContent.research.tools.join(", ") }} schema={schema} title="Research details" />
    <ListEditor table="research_metrics" onRowsChange={setMetrics} /><Panel title="Live mini preview"><MetricPreview metrics={metrics} /></Panel></>;
}

function MetricPreview({ metrics }: { metrics: Row[] }) {
  return <div className="mini-metrics">{metrics.map((metric) => <div className="mini-metric" key={metric.id}><span>{metric.label}</span><div><i style={{ width: `${metric.standard_value}%` }} /><b style={{ width: `${metric.weighted_value}%` }} /></div><small>{metric.standard_value} / {metric.weighted_value}</small></div>)}</div>;
}

function CompetitiveEditor() {
  const fields: Field[] = [{ name: "current_rating", label: "Current rating", type: "number" }, { name: "ghost_rating", label: "Rating six months ago", type: "number" }, { name: "goal_rating", label: "Goal rating", type: "number", required: true }, { name: "total_solved", label: "Total solved", type: "number" }, { name: "use_live_data", label: "Fetch Codeforces live data", type: "checkbox" }];
  const schema = z.object({ current_rating: z.coerce.number().int().min(0).max(5000).nullable(), ghost_rating: z.coerce.number().int().min(0).max(5000).nullable(), goal_rating: z.coerce.number().int().min(1).max(5000), total_solved: z.coerce.number().int().min(0).nullable(), use_live_data: z.boolean() });
  return <><SingletonForm table="cp_settings" fields={fields} initial={defaultContent.cpSettings} schema={schema} title="Competitive programming settings" /><ListEditor table="cp_topics" /><ListEditor table="think_cards" /><HeatmapEditor /></>;
}

function HeatmapEditor() {
  const { rows, setRows } = useRemoteList("heatmap_days");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const solved = rows.find((row) => row.day === date)?.solved ?? false;
  useEffect(() => { setNote(rows.find((row) => row.day === date)?.note ?? ""); }, [date, rows]);
  const save = async (day: string, nextSolved: boolean, nextNote: string | null) => {
    setSaving(true);
    const { data, error } = await supabase.from("heatmap_days").upsert({ day, solved: nextSolved, note: nextNote }, { onConflict: "day" }).select().single();
    setSaving(false);
    if (error) toast.error(error.message); else { setRows((current) => [...current.filter((row) => row.day !== day), data].sort((a, b) => a.day.localeCompare(b.day))); toast.success("Saved"); }
  };
  const monthStart = new Date(`${date.slice(0, 7)}-01T00:00:00Z`);
  const offset = (monthStart.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0)).getUTCDate();
  return <Panel title="Heatmap calendar" note="Click a day to edit its solved state"><div className="calendar-controls"><input type="month" value={date.slice(0, 7)} onChange={(event) => setDate(`${event.target.value}-01`)} /><span>{solved ? "SOLVED" : "NO SOLVE MARKED"}</span></div><div className="admin-calendar">{["M","T","W","T","F","S","S"].map((day, index) => <b key={`${day}${index}`}>{day}</b>)}{Array.from({ length: offset }, (_, index) => <i key={`blank-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => { const dayNumber = index + 1; const day = `${date.slice(0, 7)}-${String(dayNumber).padStart(2, "0")}`; const marked = rows.some((row) => row.day === day && row.solved); return <button key={day} className={marked ? "marked" : ""} onClick={() => { setDate(day); const existing = rows.find((row) => row.day === day); save(day, !existing?.solved, existing?.note ?? null); }} type="button">{dayNumber}</button>; })}</div><div className="calendar-note"><label>Note for {date}<input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional note" /></label><button className="admin-primary-button" disabled={saving} onClick={() => save(date, solved, note.trim() || null)}><Save size={14} />{saving ? "Saving…" : "Save note"}</button></div></Panel>;
}

function TeachingEditor() {
  const fields: Field[] = [{ name: "description", label: "Description", type: "textarea", required: true }, { name: "tagline_1", label: "Tagline 1", type: "textarea", required: true }, { name: "tagline_2", label: "Tagline 2", type: "textarea", required: true }, { name: "link", label: "Website URL", type: "url", required: true }];
  const schema = z.object({ description: z.string().trim().min(1), tagline_1: z.string().trim().min(1), tagline_2: z.string().trim().min(1), link: z.string().url() });
  return <SingletonForm table="teaching" fields={fields} initial={defaultContent.teaching} schema={schema} title="Teaching" />;
}

function SiteSettingsEditor() {
  const { value, setValue } = useRemoteRow("site_settings", defaultContent.siteSettings);
  const [sections, setSections] = useState(defaultContent.siteSettings.section_order);
  const [hidden, setHidden] = useState<string[]>(defaultContent.siteSettings.hidden_sections);
  const [settings, setSettings] = useState<Row>(defaultContent.siteSettings);
  const [errors, setErrors] = useState<Row>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { setSections(value.section_order); setHidden(value.hidden_sections); setSettings(value); }, [value]);
  const fields: Field[] = [{ name: "site_label", label: "Header label", required: true }, { name: "next_stop", label: "Finish line next stop", required: true }, { name: "accent_color", label: "Accent color", type: "color", required: true }, { name: "default_theme", label: "Default theme" }];
  const schema = z.object({ site_label: z.string().trim().min(1), next_stop: z.string().trim().min(1), accent_color: z.string().regex(/^#[0-9a-fA-F]{6}$/), default_theme: z.enum(["dark", "light"]) });
  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = schema.safeParse(settings);
    if (!parsed.success) { setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]))); return; }
    setErrors({}); setSaving(true);
    const { data, error } = await supabase.from("site_settings").upsert({ id: true, ...parsed.data, section_order: sections, hidden_sections: hidden }).select().single();
    setSaving(false);
    if (error) toast.error(error.message); else { setValue(data); toast.success("Saved"); }
  };
  return <Panel title="Site settings"><form className="editor-form" onSubmit={save}><div className="editor-form-grid">{fields.map((field) => <label className="editor-field" key={field.name}><span className="field-label">{field.label}</span>{field.type === "color" ? <input type="color" value={settings[field.name] ?? "#19d5f2"} onChange={(event) => setSettings((current) => ({ ...current, [field.name]: event.target.value }))} /> : field.name === "default_theme" ? <select value={settings.default_theme} onChange={(event) => setSettings((current) => ({ ...current, default_theme: event.target.value }))}><option value="dark">Dark</option><option value="light">Light</option></select> : <input value={settings[field.name] ?? ""} onChange={(event) => setSettings((current) => ({ ...current, [field.name]: event.target.value }))} />}{errors[field.name] && <small className="field-error">{errors[field.name]}</small>}</label>)}</div><h4>Section order and visibility</h4><div className="editor-row-list">{sections.map((section, index) => <div className="editor-list-row" key={section}><span className="editor-order">{String(index + 1).padStart(2, "0")}</span><b className="section-setting-label">{section}</b><label className="visibility-toggle on"><input type="checkbox" checked={!hidden.includes(section)} onChange={(event) => setHidden((current) => event.target.checked ? current.filter((item) => item !== section) : [...current, section])} />{hidden.includes(section) ? "HIDDEN" : "VISIBLE"}</label><button type="button" className="row-icon-button" disabled={index === 0} onClick={() => setSections((current) => swap(current, index, index - 1))} aria-label="Move section up"><ArrowUp size={15} /></button><button type="button" className="row-icon-button" disabled={index === sections.length - 1} onClick={() => setSections((current) => swap(current, index, index + 1))} aria-label="Move section down"><ArrowDown size={15} /></button></div>)}</div><button className="admin-primary-button" type="submit" disabled={saving}><Save size={14} />{saving ? "Saving…" : "Save settings"}</button></form></Panel>;
}

function MessagesEditor() {
  const [messages, setMessages] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const load = async () => { const { data, error } = await supabase.from("messages").select("*").order("created_at", { ascending: false }); if (error) toast.error(error.message); else setMessages(data ?? []); setLoading(false); };
  useEffect(() => { load(); }, []);
  const toggleRead = async (message: Row) => { setSavingId(message.id); const { error } = await supabase.from("messages").update({ read: !message.read }).eq("id", message.id); setSavingId(null); if (error) toast.error(error.message); else { setMessages((current) => current.map((row) => row.id === message.id ? { ...row, read: !message.read } : row)); toast.success("Saved"); } };
  const remove = async (message: Row) => { if (!window.confirm("Delete this message permanently?")) return; const { error } = await supabase.from("messages").delete().eq("id", message.id); if (error) toast.error(error.message); else { setMessages((current) => current.filter((row) => row.id !== message.id)); toast.success("Saved"); } };
  return <Panel title="Messages" note="Visible only to the admin email"><div className="message-list">{loading ? <div className="editor-loading">Loading messages…</div> : messages.length === 0 ? <div className="editor-empty">No messages received yet.</div> : messages.map((message) => <article className={`message-card ${message.read ? "is-read" : ""}`} key={message.id}><div className="message-card-head"><div><b>{message.name}</b><a href={`mailto:${encodeURIComponent(message.email)}`}>{message.email}</a></div><time>{new Date(message.created_at).toLocaleString()}</time></div><p>{message.body}</p><div className="message-actions"><button className="admin-secondary-button" disabled={savingId === message.id} onClick={() => toggleRead(message)}>{message.read ? "Mark unread" : "Mark read"}</button><button className="row-icon-button danger" onClick={() => remove(message)} aria-label="Delete message"><Trash2 size={15} /></button></div></article>)}</div></Panel>;
}

function FileUpload({ label, accept, onUploaded }: { label: string; accept: string; onUploaded: (url: string) => void; values?: Row }) {
  const [uploading, setUploading] = useState(false);
  const upload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowedTypes = accept.split(",");
    if (!allowedTypes.includes(file.type) || file.size > 10 * 1024 * 1024) { toast.error("Choose a supported file under 10 MB"); event.target.value = ""; return; }
    setUploading(true);
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
    const { data, error } = await supabase.storage.from("portfolio-assets").upload(path, file, { upsert: true, contentType: file.type });
    setUploading(false);
    if (error) { toast.error(error.message); return; }
    const { data: publicUrl } = supabase.storage.from("portfolio-assets").getPublicUrl(data.path);
    onUploaded(publicUrl.publicUrl); toast.success("Uploaded");
  };
  return <label className="file-upload"><span><Upload size={15} />{uploading ? "Uploading…" : label}</span><input type="file" accept={accept} disabled={uploading} onChange={upload} /></label>;
}

function ListRowActions({ onDelete }: { onDelete: () => void }) { return <button type="button" onClick={onDelete}><Trash2 size={14} /></button>; }

function MetricPreviewBars({ standard, weighted }: { standard: number; weighted: number }) { return <div className="mini-preview-bars"><i style={{ width: `${standard}%` }} /><b style={{ width: `${weighted}%` }} /></div>; }

