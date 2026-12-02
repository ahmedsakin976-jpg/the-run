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
        supabase.from("projects").select("*").eq("visible", true).order("sort_order"),
        supabase.from("research").select("*").maybeSingle(),
        supabase.from("research_metrics").select("*").order("sort_order"),
        supabase.from("cp_settings").select("*").maybeSingle(),
        supabase.from("cp_topics").select("*").order("sort_order"),
        supabase.from("think_cards").select("*").order("sort_order"),
        supabase.from("heatmap_days").select("*").order("day"),
        supabase.from("teaching").select("*").maybeSingle(),
        supabase.from("site_settings").select("*").maybeSingle(),
      ]);

      if (!cancelled) {
        const hasError = results.some(({ error }) => error);
        const hasEmptyTable = results.some(({ data }) => !data || (Array.isArray(data) && data.length === 0));
        if (!hasError && !hasEmptyTable) {
          const [profile, skills, projects, research, researchMetrics, cpSettings, cpTopics, thinkCards, heatmapDays, teaching, siteSettings] = results.map(({ data }) => data) as any[];
          setContent({
            profile,
            skills,
            projects,
            research: { ...research, metrics: researchMetrics },
            cpSettings,
            cpTopics,
            thinkCards,
            heatmapDays,
            teaching,
            siteSettings,
          });
        } else {
          setContent(defaultContent);
        }
        setLoading(false);
      }
    };

    load().catch(() => {
      if (!cancelled) {
        setContent(defaultContent);
        setLoading(false);
      }
    });

    return () => { cancelled = true; };
  }, []);

  return { content, loading };
}
