import { useEffect, useState } from "react";
import defaultContent from "@/data/defaultContent.js";
import { supabase } from "@/integrations/supabase/client";

type Content = typeof defaultContent;

export function useContent() {
  const [content, setContent] = useState<Content>(defaultContent);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const results = await Promise.all([
        supabase.from("profile").select("*").maybeSingle(),
        supabase.from("skills").select("*").order("sort_order"),
        supabase.from("projects").select("*").order("sort_order"),
        supabase.from("research").select("*").maybeSingle(),
        supabase.from("research_metrics").select("*").order("sort_order"),
        supabase.from("cp_settings").select("*").maybeSingle(),
        supabase.from("cp_topics").select("*").order("sort_order"),
        supabase.from("think_cards").select("*").order("sort_order"),
        supabase.from("heatmap_days").select("*").order("day"),
        supabase.from("teaching").select("*").maybeSingle(),
        supabase.from("site_settings").select("*").maybeSingle(),
      ]);

      if (cancelled) return;
      if (results.some(({ error }) => error)) {
        setContent(defaultContent);
        setLoading(false);
        return;
      }

      const data = results.map(({ data }) => data) as any[];
      const [profile, skills, projects, research, researchMetrics, cpSettings, cpTopics, thinkCards, heatmapDays, teaching, siteSettings] = data;
      setContent({
        profile: profile ?? defaultContent.profile,
        skills: skills ?? [],
        projects: projects ?? [],
        research: { ...(research ?? defaultContent.research), metrics: researchMetrics ?? [] },
        cpSettings: cpSettings ?? defaultContent.cpSettings,
        cpTopics: cpTopics ?? [],
        thinkCards: thinkCards ?? [],
        heatmapDays: heatmapDays ?? [],
        teaching: teaching ?? defaultContent.teaching,
        siteSettings: siteSettings ?? defaultContent.siteSettings,
      });
      setLoading(false);
    };

    load().catch(() => {
      if (!cancelled) {
        setContent(defaultContent);
        setLoading(false);
      }
    });

    const channel = supabase.channel("portfolio-content-live").on("postgres_changes", { event: "*", schema: "public" }, () => {
      load().catch(() => {
        if (!cancelled) setLoading(false);
      });
    }).subscribe();

    return () => { cancelled = true; void supabase.removeChannel(channel); };
  }, []);

  return { content, loading };
}

