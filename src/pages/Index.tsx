import BinaryPortrait, { PortraitPhoto } from "@/components/BinaryPortrait";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Menu, Moon, Sun } from "lucide-react";
import "@/components/CheckpointContent.css";
import "@/components/CompeteCheckpoint.css";
import "@/components/FinishCheckpoint.css";
import "@/components/ContentLoading.css";
import CompeteCheckpoint from "@/components/CompeteCheckpoint";
import FinishCheckpoint from "@/components/FinishCheckpoint";
import { safeHttpUrl } from "@/lib/safeUrl";
import { useContent } from "@/hooks/useContent";
import Preloader from "@/components/Preloader";

const pathShape = "M90 0 C90 55 24 48 24 112 S156 175 156 238 S24 302 24 365 S156 430 156 492 S24 555 24 620 S156 680 156 746 S24 810 24 874 S90 940 90 1000";

const Index = () => {
  const { content, loading } = useContent();
  const checkpoints = content.siteSettings.section_order.filter((section: string) => !content.siteSettings.hidden_sections.includes(section));
  const skills = content.skills;
  const projects = content.projects;
  const metrics = content.research.metrics;
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(content.siteSettings.default_theme === "light" ? "light" : "dark");
  const [typedRole, setTypedRole] = useState("");
  const [nameReady, setNameReady] = useState(false);
  const [metricProgress, setMetricProgress] = useState(0);
  const [introDone, setIntroDone] = useState(false);
  const pathRef = useRef<SVGPathElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cursorDotRef = useRef<HTMLDivElement>(null);
  const cursorRingRef = useRef<HTMLDivElement>(null);
  const portraitAnchor = useRef<HTMLDivElement>(null);
  const portraitSource = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<HTMLSpanElement>(null);
  const runnerRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const checkpointRefs = useRef<(SVGCircleElement | null)[]>([]);
  const animationFrame = useRef(0);
  const lastCheckpoint = useRef(-1);
  const reducedMotion = useRef(false);

  useEffect(() => {
    if (!introDone) return;
    // Render falling binary while the hero is visible and the browser tab is active.
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !hero || !context) return;
    let frame = 0;
    let active = true;
    let width = 0;
    let height = 0;
    let mouseX = -1000;
    let mouseY = -1000;
    let columns: { x: number; y: number; speed: number }[] = [];
    const resize = () => {
      const bounds = hero.getBoundingClientRect();
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      width = bounds.width;
      height = bounds.height;
      canvas.width = width * scale;
      canvas.height = height * scale;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      columns = Array.from({ length: Math.ceil(width / 19) }, (_, index) => ({ x: index * 19, y: Math.random() * height, speed: .45 + Math.random() * 1.1 }));
    };
    const onMouse = (event: MouseEvent) => { const bounds = canvas.getBoundingClientRect(); mouseX = event.clientX - bounds.left; mouseY = event.clientY - bounds.top; };
    const draw = () => {
      if (!active || document.hidden) { frame = 0; return; }
      context.clearRect(0, 0, width, height);
      context.font = '500 12px "DM Mono", monospace';
      columns.forEach((column, index) => {
        const lean = Math.max(0, 1 - Math.hypot(mouseX - column.x, mouseY - column.y) / 150);
        context.globalAlpha = .12 + (index % 4) * .035;
        context.fillStyle = index % 5 === 0 ? "#19d5f2" : "#5683ba";
        context.fillText(Math.random() > .5 ? "0" : "1", column.x + (column.x - mouseX) * lean * .19, column.y);
        column.y = column.y > height + 20 ? -10 : column.y + column.speed;
      });
      context.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else if (active && !frame) frame = requestAnimationFrame(draw); };
    const observer = new IntersectionObserver(([entry]) => { active = entry.isIntersecting; if (!active) { cancelAnimationFrame(frame); frame = 0; } else if (!document.hidden && !frame) frame = requestAnimationFrame(draw); }, { threshold: .05 });
    resize(); observer.observe(hero); window.addEventListener("resize", resize); canvas.addEventListener("mousemove", onMouse); document.addEventListener("visibilitychange", visibility);
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("resize", resize); canvas.removeEventListener("mousemove", onMouse); document.removeEventListener("visibilitychange", visibility); };
  }, [introDone]);

  useEffect(() => {
    if (!introDone) return;
    // Assemble the displayed name with a binary prelude, then type and erase each role in sequence.
    const assembly = window.setTimeout(() => setNameReady(true), 850);
    const roles = content.profile.roles;
    let roleIndex = 0;
    let letter = 0;
    let deleting = false;
    let timer = 0;
    const type = () => {
      const current = roles[roleIndex];
      letter += deleting ? -1 : 1;
      setTypedRole(current.slice(0, letter));
      let delay = deleting ? 58 : 105;
      if (!deleting && letter === current.length) { deleting = true; delay = 1150; }
      else if (deleting && letter === 0) { deleting = false; roleIndex = (roleIndex + 1) % roles.length; delay = 300; }
      timer = window.setTimeout(type, delay);
    };
    timer = window.setTimeout(type, 500);
    return () => { window.clearTimeout(assembly); window.clearTimeout(timer); };
  }, [introDone, content.profile.roles]);

  useEffect(() => {
    setTheme(content.siteSettings.default_theme === "light" ? "light" : "dark");
  }, [content.siteSettings.default_theme]);

  useEffect(() => {
    // Count research metrics up only when that checkpoint is active.
    if (activeSection !== 3) return;
    const started = performance.now();
    let frame = 0;
    const count = (now: number) => {
      setMetricProgress(Math.min(1, (now - started) / 1100));
      if (now - started < 1100) frame = requestAnimationFrame(count);
    };
    frame = requestAnimationFrame(count);
    return () => cancelAnimationFrame(frame);
  }, [activeSection]);

  useEffect(() => {
    // The pointer effects are installed only for fine pointers; magnetic offset is clamped to 8px.
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const dot = cursorDotRef.current;
    const ring = cursorRingRef.current;
    if (!dot || !ring) return;
    let x = 0, y = 0, ringX = 0, ringY = 0, frame = 0;
    const targets = Array.from(document.querySelectorAll<HTMLElement>("a, button"));
    const trail = () => { ringX += (x - ringX) * .18; ringY += (y - ringY) * .18; ring.style.transform = `translate3d(${ringX}px,${ringY}px,0)`; if (Math.abs(x - ringX) + Math.abs(y - ringY) > .5) frame = requestAnimationFrame(trail); else frame = 0; };
    const move = (event: MouseEvent) => { x = event.clientX; y = event.clientY; dot.style.transform = `translate3d(${x}px,${y}px,0)`; if (!frame) frame = requestAnimationFrame(trail); };
    const magneticMove = (event: Event) => { const target = event.currentTarget as HTMLElement; const bounds = target.getBoundingClientRect(); const pointer = event as MouseEvent; target.style.setProperty("--mag-x", `${Math.max(-8, Math.min(8, (pointer.clientX - bounds.left - bounds.width / 2) * .08))}px`); target.style.setProperty("--mag-y", `${Math.max(-8, Math.min(8, (pointer.clientY - bounds.top - bounds.height / 2) * .08))}px`); };
    const magneticReset = (event: Event) => { const target = event.currentTarget as HTMLElement; target.style.setProperty("--mag-x", "0px"); target.style.setProperty("--mag-y", "0px"); };
    const enter = () => ring.classList.add("cursor-ring-active");
    const leave = () => ring.classList.remove("cursor-ring-active");
    targets.forEach((target) => { target.addEventListener("mousemove", magneticMove); target.addEventListener("mouseleave", magneticReset); target.addEventListener("mouseenter", enter); target.addEventListener("mouseleave", leave); });
    window.addEventListener("mousemove", move);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("mousemove", move); targets.forEach((target) => { target.removeEventListener("mousemove", magneticMove); target.removeEventListener("mouseleave", magneticReset); target.removeEventListener("mouseenter", enter); target.removeEventListener("mouseleave", leave); }); };
  }, []);

  useEffect(() => {
    // Measure the actual SVG path and cache its length for scroll-linked movement.
    const path = pathRef.current;
    if (!path) return;
    let length = path.getTotalLength();
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = media.matches;
    const update = () => {
      cancelAnimationFrame(animationFrame.current);
      animationFrame.current = requestAnimationFrame(() => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const nextProgress = maxScroll > 0 ? Math.min(1, Math.max(0, (window.scrollY - 180) / Math.max(1, maxScroll - 180))) : 0;
        setProgress(nextProgress);
        const point = path.getPointAtLength(length * nextProgress);
        const matrix = path.getScreenCTM();
        if (matrix && runnerRef.current) {
          const screenPoint = new DOMPoint(point.x, point.y).matrixTransform(matrix);
          runnerRef.current.style.transform = `translate3d(${screenPoint.x}px, ${screenPoint.y}px, 0) translate(-50%, -50%)`;
        }
        const nearest = Math.min(checkpoints.length - 1, Math.floor(nextProgress * (checkpoints.length - 1) + .00001));
        setActiveSection(nearest);
        const runnerLength = reducedMotion.current ? (length * nearest) / (checkpoints.length - 1) : length * nextProgress;
        path.style.strokeDashoffset = `${length - runnerLength}`;
        if (reducedMotion.current && matrix && runnerRef.current) {
          const snapPoint = path.getPointAtLength(runnerLength);
          const screenPoint = new DOMPoint(snapPoint.x, snapPoint.y).matrixTransform(matrix);
          runnerRef.current.style.transform = `translate3d(${screenPoint.x}px, ${screenPoint.y}px, 0) translate(-50%, -50%)`;
        }
        // Interpolate the hero center to the track start, scaling down to 44px.
        // Only transform/opacity change; scrolling backwards reverses the flight.
        if (matrix && runnerRef.current && portraitAnchor.current && portraitSource.current) {
          const bounds = portraitAnchor.current.getBoundingClientRect();
          const t = reducedMotion.current ? (window.scrollY > 0 ? 1 : 0) : Math.min(1, window.scrollY / 180);
          const start = path.getPointAtLength(length * nextProgress);
          const end = new DOMPoint(start.x, start.y).matrixTransform(matrix);
          const x = bounds.left + bounds.width / 2, y = bounds.top + bounds.height / 2;
          portraitSource.current.style.opacity = String(1-t);
          portraitSource.current.style.transform = "translate("+((end.x-x)*t*256/bounds.width)+"px,"+((end.y-y)*t*256/bounds.height)+"px) scale("+(1-t*(1-44/bounds.width))+")";
          runnerRef.current.style.opacity = String(t);
          if (t < 1) runnerRef.current.style.transform = "translate3d("+(x+(end.x-x)*t)+"px,"+(y+(end.y-y)*t)+"px,0) translate(-50%,-50%) scale("+((bounds.width/44)*(1-t)+t)+")";
        }
        if (nearest !== lastCheckpoint.current) {
          if (lastCheckpoint.current >= 0) checkpointRefs.current[lastCheckpoint.current]?.classList.remove("checkpoint-arrive");
          checkpointRefs.current[nearest]?.classList.remove("checkpoint-arrive");
          void checkpointRefs.current[nearest]?.getBoundingClientRect();
          checkpointRefs.current[nearest]?.classList.add("checkpoint-arrive");
          sectionRefs.current[nearest]?.classList.add("arrived");
          if (pulseRef.current && !reducedMotion.current) {
            pulseRef.current.className = "runner-pulse";
            void pulseRef.current.offsetWidth;
            pulseRef.current.classList.add(nearest === checkpoints.length-1 ? "finish" : "arrive");
          }
          lastCheckpoint.current = nearest;
        }
      });
    };
    // On compact screens the continuous route is simplified to a straight vertical line.
    const setMobilePath = () => {
      path.setAttribute("d", window.matchMedia("(max-width: 620px)").matches ? "M90 0 L90 1000" : pathShape);
      length = path.getTotalLength();
      checkpoints.forEach((_, index) => {
        const point = path.getPointAtLength((length * index) / (checkpoints.length - 1));
        const ring = checkpointRefs.current[index];
        ring?.setAttribute("cx", `${point.x}`);
        ring?.setAttribute("cy", `${point.y}`);
      });
      update();
    };
    const onMotionChange = (event: MediaQueryListEvent) => { reducedMotion.current = event.matches; update(); };
    setMobilePath();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", setMobilePath);
    media.addEventListener("change", onMotionChange);
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveSection(sectionRefs.current.indexOf(visible.target as HTMLElement));
    }, { rootMargin: "-30% 0px -45% 0px", threshold: [0, .2, .5] });
    sectionRefs.current.forEach((section) => section && observer.observe(section));
    return () => { cancelAnimationFrame(animationFrame.current); window.removeEventListener("scroll", update); window.removeEventListener("resize", setMobilePath); media.removeEventListener("change", onMotionChange); observer.disconnect(); };
  }, []);

  const scrollToSection = (index: number) => sectionRefs.current[index]?.scrollIntoView({ behavior: reducedMotion.current ? "auto" : "smooth", block: "start" });

  return (
    <main className={`run-page min-h-screen overflow-hidden ${theme === "light" ? "light-theme" : ""}`} style={{ "--cyan": /^#[0-9a-fA-F]{6}$/.test(content.siteSettings.accent_color) ? content.siteSettings.accent_color : "#19D5F2" } as React.CSSProperties}>
      {!introDone && (
        <Preloader
          photoUrl={content.profile.photo_url}
          contentLoaded={!loading}
          onDone={() => setIntroDone(true)}
        />
      )}
      {loading && <div className="content-loading" role="status" aria-label="Loading portfolio content"><div className="loading-skeleton"><i /><i /><i /><i /></div></div>}
      <header className="site-header">
        <a className="brand" href="#start" aria-label="Binary Academy home"><span className="brand-mark"><b>B</b><i>0</i><em>1</em></span><span className="brand-copy">BINARY<span>ACADEMY</span></span></a>
        <span className="header-note">{content.siteSettings.site_label}</span>
        <button className="theme-toggle" type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation"><Menu size={20} /></button>
        <nav className={menuOpen ? "top-nav open" : "top-nav"}>{checkpoints.map((item) => <a key={item} href={`#${item.toLowerCase()}`} onClick={() => setMenuOpen(false)}>{item}</a>)}</nav>
      </header>

      {/* One continuous SVG path supplies the dim track, travelled glow, and measured checkpoint rings. */}
      <div className="track-rail" aria-hidden="true"><svg className="track-svg" viewBox="0 0 180 1000" preserveAspectRatio="none"><path ref={pathRef} className="track-base" d={pathShape} /><path className="track-progress" pathLength="1000" d={pathShape} />{checkpoints.map((_, index) => <circle key={index} ref={(node) => { checkpointRefs.current[index] = node; }} className="track-checkpoint" data-index={index} cx="90" cy={(1000 * index) / 6} r="7" />)}</svg></div>
      <div className="runner-token" ref={runnerRef} aria-hidden="true"><div className="runner-avatar"><PortraitPhoto url={content.profile.photo_url} alt="" /><span ref={pulseRef} className="runner-pulse" /></div></div>
      <nav className="track-dots" aria-label="Portfolio checkpoints">{checkpoints.map((item, index) => <button key={item} type="button" className={activeSection === index ? "track-dot active" : "track-dot"} onClick={() => scrollToSection(index)} aria-label={`Go to ${item}`} aria-current={activeSection === index ? "location" : undefined}><span>{item}</span></button>)}</nav>
      <div className="cursor-dot" ref={cursorDotRef} aria-hidden="true" /><div className="cursor-ring" ref={cursorRingRef} aria-hidden="true" />

      <div className="track-content">
        <section id="start" ref={(node) => { sectionRefs.current[0] = node; heroRef.current = node; }} className="checkpoint hero-checkpoint arrived">
          <canvas className="binary-canvas" ref={canvasRef} aria-hidden="true" />
          <div className="hero-grid"><div className="hero-copy"><div className="eyebrow"><span className="live-dot" /> PORTFOLIO / 001 — BANGLADESH</div><h1>THE<br /><span>RUN</span><sup>01</sup></h1><p className={`hero-name ${nameReady ? "name-ready" : ""}`}><span className="name-digits" aria-hidden="true">01001101 01100100 00101110</span><span>{content.profile.name}</span></p><p className="hero-sub"><span className="typed-role">{typedRole}</span><i className="typing-caret">|</i></p><div className="hero-actions"><a className="start-link magnetic-button" href="#learn">Explore the track <ArrowDown size={16} /></a><span>SCROLL TO MOVE</span></div></div>
            <div className="hero-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div ref={portraitAnchor} className="portrait-anchor"><div ref={portraitSource} className="portrait-source"><BinaryPortrait photoUrl={content.profile.photo_url} name={content.profile.photo_alt || content.profile.name} /></div></div><span className="visual-coordinate">24°52' N<br />90°43' E</span><span className="visual-index">FIG. 01 / THE RUNNER</span></div></div>
          <div className="hero-footer"><span>{content.profile.bio}</span><span>{content.profile.name}</span><span>{content.profile.roles.join(" / ")} <b>●</b></span></div>
        </section>
        {checkpoints.slice(1).map((title, index) => {
          const sectionNumber = index + 1;
          return <section id={title.toLowerCase()} ref={(node) => { sectionRefs.current[sectionNumber] = node; }} className={`checkpoint section-${sectionNumber}`} key={title}>
            <div className="section-marker"><span>0{index + 2}</span><i /></div>
            <div className="section-main">
              <div className="section-topline"><span>CHECKPOINT / 0{index + 2}</span><span>BINARY ACADEMY <b>·</b> THE RUN</span></div>
              <h2>{title}<sup>0{index + 2}</sup></h2>
              {title === "Learn" && <div className="skill-grid">{skills.map((skill) => <div className="skill-badge" key={skill.id} style={{ "--skill-level": `${skill.level === null ? 0 : skill.level * 20}%` } as React.CSSProperties}><span>{skill.name}</span><small>{skill.level === null ? (skill.exploring ? "EXPLORING" : "IN MY TOOLKIT") : `${skill.level}/5`}</small><i /></div>)}</div>}
              {title === "Build" && <div className="project-grid">{projects.filter((project) => project.visible).map((project, projectIndex) => <article className="project-card" key={project.id} onMouseMove={(event) => { const box = event.currentTarget.getBoundingClientRect(); const x = event.clientX - box.left; const y = event.clientY - box.top; event.currentTarget.style.setProperty("--glow-x", `${x}px`); event.currentTarget.style.setProperty("--glow-y", `${y}px`); event.currentTarget.style.transform = `perspective(700px) rotateX(${((y / box.height) - .5) * -7}deg) rotateY(${((x / box.width) - .5) * 7}deg)`; }} onMouseLeave={(event) => { event.currentTarget.style.transform = "perspective(700px) rotateX(0deg) rotateY(0deg)"; }}><span className="project-number">0{projectIndex + 1} / {project.status}</span><h3>{project.title}</h3><p>{project.description}</p><p className="project-stack">{project.stack.join(" · ")}</p><div className="project-links">{safeHttpUrl(project.github_url) && <a href={safeHttpUrl(project.github_url)!} target="_blank" rel="noreferrer">View source <ArrowUpRight size={12} /></a>}{safeHttpUrl(project.demo_url) && <a href={safeHttpUrl(project.demo_url)!} target="_blank" rel="noreferrer">Live demo <ArrowUpRight size={12} /></a>}{!safeHttpUrl(project.github_url) && !safeHttpUrl(project.demo_url) && <a href={`mailto:${content.profile.email}?subject=${encodeURIComponent(project.title)}`}>Ask about this project <ArrowUpRight size={12} /></a>}</div></article>)}</div>}
              {title === "Research" && <div className="research-block"><p className="research-title">{content.research.title}</p><span className="manuscript-label">{content.research.status_label}</span><div className="metric-legend"><span><i className="standard-key" /> Standard</span><span><i className="weighted-key" /> Weighted</span></div><div className="metric-list">{metrics.map((metric) => <div className="metric-row" key={metric.id}><div className="metric-heading"><b>{metric.label}</b><span>{(metric.standard_value * metricProgress).toFixed(2)} <i>/</i> {(metric.weighted_value * metricProgress).toFixed(2)}</span></div><div className="metric-track"><i className="metric-standard" style={{ width: `${metric.standard_value * metricProgress}%` }} /><i className="metric-weighted" style={{ width: `${metric.weighted_value * metricProgress}%` }} /></div></div>)}</div><p className="research-takeaway">{content.research.takeaway}</p></div>}
              {title === "Teach" && <div className="teach-block"><div className="academy-logo" aria-label="Binary Academy"><span>B</span><i>0</i><b>1</b></div><p className="teach-description">{content.teaching.description}</p><p className="teach-bangla">{content.teaching.tagline_1}<br />{content.teaching.tagline_2}</p><a className="academy-link magnetic-button" href={safeHttpUrl(content.teaching.link) ?? "#teach"} target="_blank" rel="noreferrer">Visit Binary Academy <ArrowUpRight size={15} /></a></div>}
              {title === "Compete" && <CompeteCheckpoint settings={content.cpSettings} topics={content.cpTopics} thinkCards={content.thinkCards} heatmapDays={content.heatmapDays} handle={content.profile.codeforces_handle} />}
              {title === "Finish" && <FinishCheckpoint profile={content.profile} nextStop={content.siteSettings.next_stop} />}
              <div className="section-bottom"><span>{title === "Learn" ? "SKILLS / MY TOOLKIT" : title === "Build" ? "SELECTED BUILDS" : title === "Research" ? "MODEL COMPARISON" : title === "Teach" ? "LEARN WITH BINARY ACADEMY" : title === "Compete" ? "CODEFORCES / LIVE OR SAVED DATA" : title === "Finish" ? "RUN COMPLETE / NEXT CHAPTER" : "KEEP EXPLORING"}</span><a className="magnetic-button" href={index === checkpoints.length - 2 ? "#start" : `#${checkpoints[index + 2].toLowerCase()}`} aria-label="Next checkpoint"><ArrowUpRight size={17} /></a></div>
            </div><div className="side-code">0{index + 2} / 07</div>
          </section>;
        })}
      </div>
      <footer className="site-footer"><a className="brand" href="#start"><span className="brand-mark"><b>B</b><i>0</i><em>1</em></span><span className="brand-copy">BINARY<span>ACADEMY</span></span></a><span>END OF TRACK <b>—</b> KEEP MOVING</span><a href="#start" className="back-top magnetic-button">BACK TO START ↑</a></footer>
      <div className="progress-label" aria-hidden="true">RUN PROGRESS <b>{Math.round(progress * 100).toString().padStart(2, "0")}%</b></div>
    </main>
  );
};

export default Index;
