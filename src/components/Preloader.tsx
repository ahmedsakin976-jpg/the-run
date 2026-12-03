import { useCallback, useEffect, useRef, useState } from "react";
import { PortraitPhoto } from "@/components/BinaryPortrait";
import "./Preloader.css";

interface PreloaderProps {
  photoUrl?: string | null;
  contentLoaded: boolean;
  onDone: () => void;
}

type Phase = "loading" | "countdown" | "gate";

const SESSION_KEY = "sa_preloader_seen";
const MIN_DISPLAY_MS = 1800; // minimum loading display time
const HARD_TIMEOUT_MS = 6000; // hard cap — never trap the visitor
const COUNTDOWN_STEP_MS = 300; // each of 3, 2, 1, GO
const GATE_MS = 800; // gate slide duration

/**
 * Preloader — "The Starting Gun"
 *
 * PHASE 1 (LOADING): real weighted progress across 4 tasks (fonts, content,
 *   photo, codeforces). A canvas of drifting binary digits sits behind a
 *   horizontal track; a runner token rides the fill.
 * PHASE 2 (COUNTDOWN): 3 → 2 → 1 → GO, each scaling in and fading out.
 * PHASE 3 (GATE): two overlay halves slide apart to reveal the hero.
 */
export default function Preloader({ photoUrl, contentLoaded, onDone }: PreloaderProps) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [displayProgress, setDisplayProgress] = useState(0); // smoothed 0–100
  const [realProgress, setRealProgress] = useState(0); // true weighted 0–100
  const [status, setStatus] = useState("loading fonts");
  const [countdownValue, setCountdownValue] = useState<string>("3");
  const [runnerPulse, setRunnerPulse] = useState(false);
  const [gateState, setGateState] = useState<"closed" | "opening">("closed");

  const rafRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startTimeRef = useRef(0);
  const tasksRef = useRef({ fonts: false, content: false, photo: false, codeforces: false });
  const timeoutsRef = useRef<number[]>([]);
  const doneRef = useRef(false);
  const lastAnnouncedRef = useRef(0);

  // ── session gate: show once per browser session ──────────────────────────
  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      // storage unavailable — show each time
    }
    if (seen) {
      doneRef.current = true;
      onDone();
      return;
    }
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // ignore
    }
  }, [onDone]);

  // ── scroll lock while preloader is visible ───────────────────────────────
  useEffect(() => {
    if (doneRef.current) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // ── REAL PROGRESS: track 4 weighted tasks (25% each) ─────────────────────
  const updateStatus = useCallback(() => {
    const t = tasksRef.current;
    if (!t.fonts) setStatus("loading fonts");
    else if (!t.content) setStatus("loading content");
    else if (!t.photo) setStatus("loading photo");
    else if (!t.codeforces) setStatus("loading codeforces");
    else setStatus("ready");
  }, []);

  const markDone = useCallback((task: keyof typeof tasksRef.current) => {
    if (doneRef.current || tasksRef.current[task]) return;
    tasksRef.current[task] = true;
    const t = tasksRef.current;
    const completed = [t.fonts, t.content, t.photo, t.codeforces].filter(Boolean).length;
    setRealProgress((completed / 4) * 100);
    updateStatus();
  }, [updateStatus]);

  useEffect(() => {
    if (doneRef.current) return;
    let cancelled = false;

    // Task 1 — fonts ready
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => markDone("fonts")).catch(() => markDone("fonts"));
    } else {
      markDone("fonts");
    }

    // Task 2 — first content fetch finishing (success or fallback)
    if (contentLoaded) {
      markDone("content");
    }

    // Task 3 — profile photo preloaded (skip if missing)
    if (!photoUrl) {
      markDone("photo");
    } else {
      const img = new Image();
      img.onload = () => markDone("photo");
      img.onerror = () => {
        setStatus("using saved data");
        markDone("photo");
      };
      img.src = photoUrl;
    }

    // Task 4 — Codeforces fetch attempt (never wait longer than 2s)
    const cfController = new AbortController();
    const cfTimeout = window.setTimeout(() => {
      cfController.abort();
      if (!cancelled) {
        setStatus("using saved data");
        markDone("codeforces");
      }
    }, 2000);
    fetch("https://codeforces.com/api/problemset.problems", {
      signal: cfController.signal,
    })
      .then(() => {
        window.clearTimeout(cfTimeout);
        markDone("codeforces");
      })
      .catch(() => {
        window.clearTimeout(cfTimeout);
        if (!cancelled) {
          setStatus("using saved data");
          markDone("codeforces");
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(cfTimeout);
      cfController.abort();
    };
  }, [contentLoaded, photoUrl, markDone]);

  // ── re-check content task when contentLoaded flips true ──────────────────
  useEffect(() => {
    if (doneRef.current || !contentLoaded) return;
    markDone("content");
  }, [contentLoaded, markDone]);

  // ── SMOOTH DISPLAY + PHASE TRANSITION: single rAF loop during loading ────
  useEffect(() => {
    if (phase !== "loading" || doneRef.current) return;
    startTimeRef.current = performance.now();
    const loop = (now: number) => {
      // Smoothly ease displayed number toward real value.
      setDisplayProgress((prev) => {
        const next = prev + (realProgress - prev) * 0.12;
        return Math.abs(next - realProgress) < 0.1 ? realProgress : next;
      });

      const elapsed = now - startTimeRef.current;

      // Hard timeout — jump to 100 and continue with fallback data.
      if (elapsed >= HARD_TIMEOUT_MS) {
        setRealProgress(100);
        setDisplayProgress(100);
        setStatus("ready");
        setPhase("countdown");
        cancelAnimationFrame(rafRef.current);
        return;
      }

      // Natural completion: real=100, display caught up, min time elapsed.
      if (realProgress >= 100 && displayProgress >= 99 && elapsed >= MIN_DISPLAY_MS) {
        setPhase("countdown");
        cancelAnimationFrame(rafRef.current);
        return;
      }

      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [phase, realProgress]);

  // ── PHASE 2: COUNTDOWN 3 → 2 → 1 → GO ────────────────────────────────────
  useEffect(() => {
    if (phase !== "countdown" || doneRef.current) return;
    const steps = ["3", "2", "1", "GO"];
    let i = 0;
    setCountdownValue(steps[0]);
    const advance = () => {
      i += 1;
      if (i < steps.length) {
        setCountdownValue(steps[i]);
        timeoutsRef.current.push(window.setTimeout(advance, COUNTDOWN_STEP_MS));
      } else {
        // On GO — single cyan glow pulse on the runner token.
        setRunnerPulse(true);
        timeoutsRef.current.push(
          window.setTimeout(() => {
            // PHASE 3: gate opens.
            setGateState("opening");
            setPhase("gate");
          }, COUNTDOWN_STEP_MS),
        );
      }
    };
    timeoutsRef.current.push(window.setTimeout(advance, COUNTDOWN_STEP_MS));
    return () => {
      timeoutsRef.current.forEach((t) => window.clearTimeout(t));
      timeoutsRef.current = [];
    };
  }, [phase]);

  // ── PHASE 3: GATE → unmount + release scroll + focus main ────────────────
  useEffect(() => {
    if (phase !== "gate" || doneRef.current) return;
    const t = window.setTimeout(() => {
      doneRef.current = true;
      // Release scroll lock.
      document.body.style.overflow = "";
      // Move focus to the page's main content.
      const main = document.querySelector<HTMLElement>("main, [role='main'], #start");
      main?.focus?.();
      main?.setAttribute?.("tabindex", "-1");
      main?.focus?.();
      onDone();
    }, GATE_MS);
    return () => window.clearTimeout(t);
  }, [phase, onDone]);

  // ── CANVAS: drifting binary particles ────────────────────────────────────
  useEffect(() => {
    if (doneRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frame = 0;
    let active = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    // 150–250 particles, capped at 200.
    const COUNT = 200;
    const particles = Array.from({ length: COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: 0.0004 + Math.random() * 0.0012,
      bright: Math.random() < 0.08, // a few brighter cyan ones
      char: Math.random() > 0.5 ? "0" : "1",
    }));

    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const draw = () => {
      if (!active || document.hidden) {
        frame = 0;
        return;
      }
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.font = '500 11px "DM Mono", monospace';
      ctx.textAlign = "center";
      for (const p of particles) {
        ctx.fillStyle = p.bright ? "rgba(25,213,242,0.85)" : "rgba(86,131,186,0.35)";
        ctx.fillText(p.char, p.x * window.innerWidth, p.y * window.innerHeight);
        p.y -= p.speed;
        if (p.y < -0.02) {
          p.y = 1.02;
          p.x = Math.random();
        }
      }
      frame = requestAnimationFrame(draw);
    };

    const visibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (active && !frame) {
        frame = requestAnimationFrame(draw);
      }
    };

    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  // ── SKIP: jump straight to gate-open ─────────────────────────────────────
  const handleSkip = useCallback(() => {
    if (doneRef.current) return;
    timeoutsRef.current.forEach((t) => window.clearTimeout(t));
    timeoutsRef.current = [];
    setDisplayProgress(100);
    setRealProgress(100);
    setStatus("ready");
    setGateState("opening");
    setPhase("gate");
  }, []);

  // ── aria-live: announce only at 25% steps ────────────────────────────────
  const announcedStep = Math.floor(displayProgress / 25) * 25;
  const liveText =
    announcedStep !== lastAnnouncedRef.current && announcedStep > 0
      ? (lastAnnouncedRef.current = announcedStep, `${announcedStep} percent. ${status}.`)
      : "";

  // ── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div
      className="preloader-overlay"
      data-phase={phase}
      role="status"
      aria-live="polite"
    >
      <span className="preloader-live">{liveText}</span>

      {/* Canvas of drifting binary digits */}
      <canvas ref={canvasRef} className="preloader-canvas" aria-hidden="true" />

      {/* Branding mark (B/0/1 motif) */}
      <div className="preloader-brand" aria-hidden="true">
        <b>B</b>
        <i>0</i>
        <em>1</em>
      </div>

      {/* PHASE 1: track + fill + runner */}
      <div className="preloader-track" aria-hidden="true">
        <div className="preloader-track-fill" style={{ width: `${displayProgress}%` }} />
        <div
          className={`preloader-runner${runnerPulse ? " pulse" : ""}${phase === "gate" ? " fade-out" : ""}`}
          style={{ left: `${displayProgress}%` }}
        >
          {photoUrl ? <PortraitPhoto url={photoUrl} alt="" /> : "1"}
        </div>
      </div>

      <div className="preloader-counter" aria-hidden="true">
        {Math.round(displayProgress)}
        <span style={{ fontSize: "0.5em", marginLeft: "4px" }}>%</span>
      </div>

      <div className="preloader-status" aria-hidden="true">
        {status}
      </div>

      {/* PHASE 2: countdown number */}
      {phase === "countdown" && (
        <div
          key={countdownValue}
          className="preloader-countdown"
          data-value={countdownValue}
          aria-hidden="true"
        >
          {countdownValue}
        </div>
      )}

      {/* PHASE 3: gate halves slide apart */}
      {phase === "gate" && (
        <div className="preloader-gate" data-state={gateState} aria-hidden="true">
          <div className="preloader-gate-half top" />
          <div className="preloader-gate-half bottom" />
        </div>
      )}

      {/* Skip button — bottom right, visible keyboard focus */}
      <button
        type="button"
        className="preloader-skip"
        onClick={handleSkip}
        aria-label="Skip intro animation"
      >
        Skip
      </button>
    </div>
  );
}