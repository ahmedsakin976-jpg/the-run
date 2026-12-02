import { useEffect, useMemo, useState } from "react";

type UserInfo = { rating?: number; maxRating?: number };
type RatingChange = { ratingUpdateTimeSeconds: number; newRating: number };
type Submission = { verdict?: string; creationTimeSeconds: number; problem: { contestId?: number; index?: string; name: string } };
type Topic = { name: string; count: number | null; best: string };

// Fallback values are deliberately explicit placeholders, never fabricated stats.
const DATA = {
  currentRating: null as number | null,
  ratingSixMonthsAgo: null as number | null,
  acceptedProblems: null as number | null,
  topics: ["Arrays/Strings", "Hash Maps", "Binary Search", "Trees/BST", "BFS/DFS", "Dijkstra", "Kruskal/MST", "DSU", "Modular Arithmetic", "Number Theory"],
};
const topicLinks = [[0,1],[0,2],[1,2],[2,3],[3,4],[4,5],[4,6],[6,7],[7,8],[8,9],[2,5],[3,6]];
const format = (value: number | null) => value === null ? "[N]" : Math.round(value).toLocaleString();

export default function CompeteCheckpoint() {
  const [live, setLive] = useState(false);
  const [rating, setRating] = useState<number | null>(DATA.currentRating);
  const [oldRating, setOldRating] = useState<number | null>(DATA.ratingSixMonthsAgo);
  const [accepted, setAccepted] = useState<number | null>(DATA.acceptedProblems);
  const [topicData, setTopicData] = useState<Topic[]>(DATA.topics.map((name) => ({ name, count: null, best: "[N]" })));
  const [heat, setHeat] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [infoResponse, ratingResponse, statusResponse] = await Promise.all([
          fetch("https://codeforces.com/api/user.info?handles=ahmed_shahriyar"),
          fetch("https://codeforces.com/api/user.rating?handle=ahmed_shahriyar"),
          fetch("https://codeforces.com/api/user.status?handle=ahmed_shahriyar"),
        ]);
        if (![infoResponse, ratingResponse, statusResponse].every((response) => response.ok)) throw new Error("Codeforces request failed");
        const [info, ratings, submissions] = await Promise.all([infoResponse.json(), ratingResponse.json(), statusResponse.json()]);
        if (![info, ratings, submissions].every((payload) => payload.status === "OK")) throw new Error("Codeforces API returned an error");
        if (cancelled) return;
        const user: UserInfo | undefined = info.result?.[0];
        const history: RatingChange[] = ratings.result ?? [];
        const sixMonthsAgo = Date.now() / 1000 - 183 * 24 * 60 * 60;
        const prior = [...history].reverse().find((item) => item.ratingUpdateTimeSeconds <= sixMonthsAgo);
        const acceptedByKey = new Map<string, Submission>();
        (submissions.result as Submission[]).forEach((submission) => {
          if (submission.verdict !== "OK") return;
          const problemKey = `${submission.problem.contestId ?? ""}-${submission.problem.index ?? submission.problem.name}`;
          const previous = acceptedByKey.get(problemKey);
          if (!previous || previous.creationTimeSeconds > submission.creationTimeSeconds) acceptedByKey.set(problemKey, submission);
        });
        const days = new Map<string, number>();
        Array.from(acceptedByKey.values()).forEach((submission) => {
          const date = new Date(submission.creationTimeSeconds * 1000).toISOString().slice(0, 10);
          days.set(date, (days.get(date) ?? 0) + 1);
        });
        const best = Array.from(acceptedByKey.values());
        const topicMatchers = [/arrays|strings/i, /hash|map/i, /binary search/i, /trees|dfs and similar/i, /dfs and similar|graphs/i, /shortest paths|dijkstra/i, /minimum spanning tree|mst/i, /dsu|disjoint set/i, /math|number theory/i, /number theory/i];
        const topicList = DATA.topics.map((name, index) => {
          const solved = best.filter((submission) => topicMatchers[index].test((submission.problem as Submission["problem"] & { tags?: string[] }).tags?.join(" ") ?? ""));
          return { name, count: solved.length, best: solved[0]?.problem.name ?? "—" };
        });
        setRating(user?.rating ?? null);
        setOldRating(prior?.newRating ?? null);
        setAccepted(acceptedByKey.size);
        setTopicData(topicList);
        setHeat(days);
        setLive(true);
      } catch {
        if (!cancelled) setLive(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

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

  const ghostAhead = rating !== null && oldRating !== null ? Math.max(0, Math.min(100, ((rating - oldRating) / Math.max(Math.abs(rating - oldRating), 120)) * 44 + 50)) : 50;
  const milestonePosition = (milestone: number) => rating === null ? null : rating === 1200 ? (milestone >= rating ? 100 : 0) : Math.max(0, Math.min(100, ((milestone - rating) / (1200 - rating)) * 100));

  return <div className="compete-content">
    <div className="cf-status"><span className={live ? "data-light is-live" : "data-light"} />{live ? "LIVE DATA" : "SAVED DATA · [N] PLACEHOLDERS"}</div>
    <div className="ghost-race"><div className="race-heading"><span>GHOST RACE / 6 MONTHS</span><b>{format(oldRating)} <i>→</i> {format(rating)}</b></div><div className="mini-race"><div className="race-trackline" /><span className="race-dot ghost-dot" style={{ left: "50%" }} /><span className="race-dot current-dot" style={{ left: `${ghostAhead}%` }} /><span className="race-runner-label ghost-label">−6M</span><span className="race-runner-label current-label">NOW</span></div><div className="race-key"><span><i className="key-current" /> CURRENT <b>{format(rating)}</b></span><span><i className="key-ghost" /> SIX MONTHS AGO <b>{format(oldRating)}</b></span></div></div>
    <div className="race-to-rating"><div className="race-heading"><span>RACE TO 1200</span><b>{format(rating)} <i>→</i> 1200</b></div><div className="rating-track"><div className="rating-fill" style={{ width: "0%" }} /><span className="rating-current-mark" /><span className="rating-end-label">1200</span>{[1000, 1100, 1200].map((milestone) => <div className={`rating-flag ${rating !== null && rating >= milestone ? "passed" : ""}`} key={milestone} style={{ left: `${milestonePosition(milestone) ?? 0}%`, opacity: rating === null ? 0 : 1 }}><i>⚑</i><span>{milestone}</span></div>)}</div><p className="rating-note">CURRENT RATING: {format(rating)} <span>·</span> ACCEPTED: {format(accepted)} PROBLEMS</p></div>
    <div className="constellation-block"><div className="viz-label">SKILL CONSTELLATION <span>TOPIC / ACCEPTED SOLVES</span></div><div className="constellation"><svg className="constellation-lines" viewBox="0 0 400 220" aria-hidden="true">{topicLinks.map(([a,b]) => <line key={`${a}-${b}`} x1={starCoords[a].x} y1={starCoords[a].y} x2={starCoords[b].x} y2={starCoords[b].y} className={`constellation-link related-${a} related-${b}`} />)}</svg>{topicData.map((topic,index) => <div className={`constellation-star star-${index}`} key={topic.name} style={{ left: `${(starCoords[index].x / 4)}%`, top: `${(starCoords[index].y / 2.2)}%`, "--star-size": `${topic.count === null ? 8 : Math.max(5, Math.min(18, 5 + topic.count / 10))}px` } as React.CSSProperties} tabIndex={0}><i /><div className="star-tip"><b>{topic.name}</b><span>ACCEPTED: {topic.count === null ? "[N]" : topic.count}</span><span>BEST: {topic.best}</span></div></div>)}</div></div>
    <div className="heatmap-block"><div className="viz-label">BINARY HEATMAP <span>1 = ACCEPTED SOLVE / 0 = NO ACCEPTED SOLVE</span></div><div className="heatmap" aria-label="365-day accepted-problem activity heatmap">{heatDays.map((day,index) => <span key={day.date} className={`heat-cell ${day.count ? "solved" : "empty"}`} style={{ "--wave-delay": `${Math.floor(index / 7) * 16}ms` } as React.CSSProperties} title={`${day.date}: ${day.count ? `${day.count} accepted` : "no accepted solve"}`}>{day.count ? "1" : "0"}</span>)}</div><div className="heatmap-foot"><span>LAST 365 DAYS</span><span>{live ? "ACCEPTED SUBMISSIONS" : "[N] · SAVED DATA PLACEHOLDER"}</span></div></div>
    <div className="think-grid"><div className="viz-label">HOW I THINK <span>FLIP TO REVEAL</span></div>{["Approach", "Key insight", "Complexity"].map((label) => <div className="think-card" key={label} tabIndex={0}><div className="think-card-inner"><div className="think-front"><span>01 / NOTE</span><b>{label}</b><i>FLIP ↻</i></div><div className="think-back"><b>{label}</b><span>Approach: [PLACEHOLDER]</span><span>Key insight: [PLACEHOLDER]</span><span>Complexity: [PLACEHOLDER]</span><span>Bug fixed: [PLACEHOLDER]</span></div></div></div>)}</div>
  </div>;
}

const starCoords = [{x:32,y:110},{x:75,y:47},{x:118,y:105},{x:164,y:50},{x:205,y:118},{x:251,y:55},{x:291,y:120},{x:330,y:52},{x:361,y:148},{x:120,y:185}];
;