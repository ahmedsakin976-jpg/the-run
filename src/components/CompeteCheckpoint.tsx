import { useEffect, useMemo, useState } from "react";

type Topic = { id: string; topic: string; solved_count: number | null; best_problem: string | null; sort_order: number };
type ThinkCard = { id: string; problem_name: string; topic: string; approach: string; insight: string; complexity: string; bug_fixed: string; sort_order: number };
type Props = { settings: any; topics: Topic[]; thinkCards: ThinkCard[]; heatmapDays: { day: string; solved: boolean; note: string | null }[]; handle: string };
const topicLinks = [[0,1],[0,2],[1,2],[2,3],[3,4],[4,5],[4,6],[6,7],[7,8],[8,9],[2,5],[3,6]];
const starCoords = [{x:32,y:110},{x:75,y:47},{x:118,y:105},{x:164,y:50},{x:205,y:118},{x:251,y:55},{x:291,y:120},{x:330,y:52},{x:361,y:148},{x:120,y:185}];
const format = (value: number | null) => value === null ? "—" : Math.round(value).toLocaleString();

export default function CompeteCheckpoint({ settings, topics, thinkCards, heatmapDays: savedDays, handle }: Props) {
  const [live, setLive] = useState(false);
  const [rating, setRating] = useState<number | null>(settings.current_rating);
  const [oldRating, setOldRating] = useState<number | null>(settings.ghost_rating);
  const [accepted, setAccepted] = useState<number | null>(settings.total_solved);
  const [topicData, setTopicData] = useState(topics);
  const [heat, setHeat] = useState<Map<string, number>>(() => new Map(savedDays.filter((day) => day.solved).map((day) => [day.day, 1])));

  useEffect(() => {
    if (!settings.use_live_data) return;
    let cancelled = false;
    const load = async () => {
      try {
        const [infoResponse, ratingResponse, statusResponse] = await Promise.all([
          fetch(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`),
          fetch(`https://codeforces.com/api/user.rating?handle=${encodeURIComponent(handle)}`),
          fetch(`https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}`),
        ]);
        if (![infoResponse, ratingResponse, statusResponse].every((response) => response.ok)) throw new Error("Codeforces request failed");
        const [info, ratings, submissions] = await Promise.all([infoResponse.json(), ratingResponse.json(), statusResponse.json()]);
        if (![info, ratings, submissions].every((payload) => payload.status === "OK")) throw new Error("Codeforces API returned an error");
        if (cancelled) return;
        const history = ratings.result ?? [];
        const sixMonthsAgo = Date.now() / 1000 - 183 * 24 * 60 * 60;
        const prior = [...history].reverse().find((item: any) => item.ratingUpdateTimeSeconds <= sixMonthsAgo);
        const acceptedByKey = new Map<string, any>();
        (submissions.result as any[]).forEach((submission) => {
          if (submission.verdict !== "OK") return;
          const key = `${submission.problem.contestId ?? ""}-${submission.problem.index ?? submission.problem.name}`;
          const previous = acceptedByKey.get(key);
          if (!previous || previous.creationTimeSeconds > submission.creationTimeSeconds) acceptedByKey.set(key, submission);
        });
        const acceptedOnce = Array.from(acceptedByKey.values());
        const dayCounts = new Map<string, number>();
        acceptedOnce.forEach((submission) => {
          const day = new Date(submission.creationTimeSeconds * 1000).toISOString().slice(0, 10);
          dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
        });
        const topicPatterns = [/arrays|strings/i, /hash|map/i, /binary search/i, /trees|dfs and similar/i, /dfs and similar|graphs/i, /shortest paths|dijkstra/i, /minimum spanning tree|mst/i, /dsu|disjoint set/i, /math|number theory/i, /number theory/i];
        setTopicData(topics.map((topic, index) => {
          const matched = acceptedOnce.filter((submission) => topicPatterns[index].test((submission.problem.tags ?? []).join(" ")));
          return { ...topic, solved_count: matched.length, best_problem: matched[0]?.problem.name ?? "—" };
        }));
        setRating(info.result?.[0]?.rating ?? null);
        setOldRating(prior?.newRating ?? null);
        setAccepted(acceptedOnce.length);
        setHeat(dayCounts);
        setLive(true);
      } catch {
        if (!cancelled) setLive(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [settings.use_live_data, handle, topics]);

  const heatDays = useMemo(() => {
    const days: { date: string; count: number }[] = [];
    const end = new Date();
    end.setUTCHours(0, 0, 0, 0);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 364);
    for (let day = 0; day < 365; day++) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + day);
      const key = date.toISOString().slice(0, 10);
      days.push({ date: key, count: heat.get(key) ?? 0 });
    }
    return days;
  }, [heat]);

  const ghostAhead = rating !== null && oldRating !== null ? Math.max(0, Math.min(100, 52 + (rating - oldRating) / 20)) : 52;
  const milestonePosition = (milestone: number) => rating === null ? null : rating >= 1200 ? 100 : Math.max(0, Math.min(100, ((milestone - rating) / (1200 - rating)) * 100));
  const dataTopics = topics.map((topic) => topic.topic);

  return <div className="compete-content">
    <div className="cf-status"><span className={live ? "data-light is-live" : "data-light"} />{live ? "LIVE DATA" : "SAVED DATA · — = NOT AVAILABLE"}</div>
    <div className="ghost-race"><div className="race-heading"><span>GHOST RACE / 6 MONTHS</span><b>{format(oldRating)} <i>→</i> {format(rating)}</b></div><div className="mini-race"><div className="race-trackline" /><span className="race-dot ghost-dot" style={{ left: "50%" }} /><span className="race-dot current-dot" style={{ left: `${ghostAhead}%` }} /><span className="race-runner-label ghost-label">−6M</span><span className="race-runner-label current-label">NOW</span></div><div className="race-key"><span><i className="key-current" /> CURRENT <b>{format(rating)}</b></span><span><i className="key-ghost" /> SIX MONTHS AGO <b>{format(oldRating)}</b></span></div></div>
    <div className="race-to-rating"><div className="race-heading"><span>RACE TO {settings.goal_rating}</span><b>{format(rating)} <i>→</i> {settings.goal_rating}</b></div><div className="rating-track"><div className="rating-fill" style={{ width: "0%" }} />{[1000, 1100, settings.goal_rating].map((milestone) => <div className={`rating-flag ${rating !== null && rating >= milestone ? "passed" : ""}`} key={milestone} style={{ left: `${milestonePosition(milestone) ?? 0}%`, opacity: rating === null ? 0.45 : 1 }}><i>⚑</i><span>{milestone}</span></div>)}</div><p className="rating-note">CURRENT RATING: {format(rating)} <span>·</span> ACCEPTED: {format(accepted)} PROBLEMS</p></div>
    <div className="constellation-block"><div className="viz-label">SKILL CONSTELLATION <span>TOPIC / ACCEPTED SOLVES</span></div><div className="constellation"><svg className="constellation-lines" viewBox="0 0 400 220" aria-hidden="true">{topicLinks.map(([a,b]) => <line key={`${a}-${b}`} x1={starCoords[a].x} y1={starCoords[a].y} x2={starCoords[b].x} y2={starCoords[b].y} className={`constellation-link related-${a} related-${b}`} />)}</svg>{topicData.map((topic,index) => <div className={`constellation-star star-${index}`} key={topic.id} style={{ left: `${starCoords[index].x / 4}%`, top: `${starCoords[index].y / 2.2}%`, "--star-size": `${topic.solved_count === null ? 8 : Math.max(5, Math.min(18, 5 + topic.solved_count / 10))}px` } as React.CSSProperties} tabIndex={0}><i /><div className="star-tip"><b>{topic.topic}</b><span>ACCEPTED: {topic.solved_count ?? "—"}</span><span>BEST: {topic.best_problem ?? "—"}</span></div></div>)}</div></div>
    <div className="heatmap-block"><div className="viz-label">BINARY HEATMAP <span>1 = ACCEPTED SOLVE / 0 = NO ACCEPTED SOLVE</span></div><div className="heatmap" aria-label="365-day accepted-problem activity heatmap">{heatDays.map((day,index) => <span key={day.date} className={`heat-cell ${day.count ? "solved" : "empty"}`} style={{ "--wave-delay": `${Math.floor(index / 7) * 16}ms` } as React.CSSProperties} title={`${day.date}: ${day.count ? `${day.count} accepted` : "no accepted solve"}`}>{day.count ? "1" : "0"}</span>)}</div><div className="heatmap-foot"><span>LAST 365 DAYS</span><span>{live ? "ACCEPTED SUBMISSIONS" : "SAVED ACTIVITY"}</span></div></div>
    <div className="think-grid"><div className="viz-label">HOW I THINK <span>FLIP TO REVEAL</span></div>{thinkCards.map((card) => <div className="think-card" key={card.id} tabIndex={0}><div className="think-card-inner"><div className="think-front"><span>{card.topic}</span><b>{card.problem_name}</b><i>FLIP ↻</i></div><div className="think-back"><b>{card.problem_name}</b><span>Approach: {card.approach}</span><span>Key insight: {card.insight}</span><span>Complexity: {card.complexity}</span><span>{card.topic.startsWith("Worked example") ? "Watch out for: " : "Bug fixed: "}{card.bug_fixed}</span></div></div></div>)}</div>
  </div>;
}
