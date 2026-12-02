import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Menu } from "lucide-react";

const checkpoints = ["Start", "Learn", "Build", "Research", "Compete", "Teach", "Finish"];
const pathShape = "M90 0 C90 55 24 48 24 112 S156 175 156 238 S24 302 24 365 S156 430 156 492 S24 555 24 620 S156 680 156 746 S24 810 24 874 S90 940 90 1000";

const Index = () => {
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathRef = useRef<SVGPathElement>(null);
  const runnerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const checkpointRefs = useRef<(SVGCircleElement | null)[]>([]);
  const animationFrame = useRef(0);
  const lastCheckpoint = useRef(-1);
  const reducedMotion = useRef(false);

  useEffect(() => {
    // Measure the actual SVG path and cache checkpoint positions once the layout exists.
    const path = pathRef.current;
    if (!path) return;
    let length = path.getTotalLength();
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = media.matches;

    const update = () => {
      cancelAnimationFrame(animationFrame.current);
      animationFrame.current = requestAnimationFrame(() => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const nextProgress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
        setProgress(nextProgress);

        // Convert the measured path point into viewport coordinates for the fixed runner token.
        const point = path.getPointAtLength(length * nextProgress);
        const matrix = path.getScreenCTM();
        if (matrix && runnerRef.current) {
          const screenPoint = new DOMPoint(point.x, point.y).matrixTransform(matrix);
          runnerRef.current.style.transform = `translate3d(${screenPoint.x}px, ${screenPoint.y}px, 0) translate(-50%, -50%)`;
        }

        // Keep the nearest checkpoint lit; reduced motion snaps precisely to its measured point.
        const nearest = Math.min(checkpoints.length - 1, Math.round(nextProgress * (checkpoints.length - 1)));
        setActiveSection(nearest);
        const runnerLength = reducedMotion.current ? (length * nearest) / (checkpoints.length - 1) : length * nextProgress;
        path.style.strokeDashoffset = `${length - runnerLength}`;
        if (reducedMotion.current && matrix && runnerRef.current) {
          const snapPoint = path.getPointAtLength(runnerLength);
          const screenPoint = new DOMPoint(snapPoint.x, snapPoint.y).matrixTransform(matrix);
          runnerRef.current.style.transform = `translate3d(${screenPoint.x}px, ${screenPoint.y}px, 0) translate(-50%, -50%)`;
        }

        if (nearest !== lastCheckpoint.current) {
          if (lastCheckpoint.current >= 0) checkpointRefs.current[lastCheckpoint.current]?.classList.remove("checkpoint-arrive");
          checkpointRefs.current[nearest]?.classList.remove("checkpoint-arrive");
          void checkpointRefs.current[nearest]?.getBoundingClientRect();
          checkpointRefs.current[nearest]?.classList.add("checkpoint-arrive");
          lastCheckpoint.current = nearest;
        }
      });
    };

    // A straight path on compact screens keeps the track clear and legible.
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
    }, { rootMargin: "-30% 0px -45% 0px", threshold: [0, 0.2, 0.5] });
    sectionRefs.current.forEach((section) => section && observer.observe(section));

    return () => {
      cancelAnimationFrame(animationFrame.current);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", setMobilePath);
      media.removeEventListener("change", onMotionChange);
      observer.disconnect();
    };
  }, []);

  const scrollToSection = (index: number) => {
    sectionRefs.current[index]?.scrollIntoView({ behavior: reducedMotion.current ? "auto" : "smooth", block: "start" });
  };

  return (
    <main className="run-page min-h-screen overflow-hidden">
      <header className="site-header">
        <a className="brand" href="#start" aria-label="Binary Academy home"><span className="brand-mark"><b>B</b><i>0</i><em>1</em></span><span className="brand-copy">BINARY<span>ACADEMY</span></span></a>
        <span className="header-note">A PERSONAL RUN / 2025</span>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation"><Menu size={20} /></button>
        <nav className={menuOpen ? "top-nav open" : "top-nav"}>{checkpoints.map((item, index) => <a key={item} href={`#${item.toLowerCase()}`} onClick={() => setMenuOpen(false)}>{item}</a>)}</nav>
      </header>

      {/* One continuous SVG path supplies the dim track, travelled glow, and measured checkpoint rings. */}
      <div className="track-rail" ref={trackRef} aria-hidden="true">
        <svg className="track-svg" viewBox="0 0 180 1000" preserveAspectRatio="none">
          <path ref={pathRef} className="track-base" d={pathShape} />
          <path className="track-progress" pathLength="1000" d={pathShape} />
          {checkpoints.map((_, index) => {
            const point = { x: 90, y: (1000 * index) / (checkpoints.length - 1) };
            return <circle key={index} ref={(node) => { checkpointRefs.current[index] = node; }} className="track-checkpoint" data-index={index} cx={point.x} cy={point.y} r="7" />;
          })}
        </svg>
      </div>
      <div className="runner-token" ref={runnerRef} aria-hidden="true">1</div>

      {/* Fixed dot navigation stays available while reading and scrolls directly to each checkpoint. */}
      <nav className="track-dots" aria-label="Portfolio checkpoints">
        {checkpoints.map((item, index) => <button key={item} type="button" className={activeSection === index ? "track-dot active" : "track-dot"} onClick={() => scrollToSection(index)} aria-label={`Go to ${item}`} aria-current={activeSection === index ? "location" : undefined}><span>{item}</span></button>)}
      </nav>

      <div className="track-content">
        <section id="start" ref={(node) => { sectionRefs.current[0] = node; }} className="checkpoint hero-checkpoint">
          <div className="hero-grid"><div className="hero-copy"><div className="eyebrow"><span className="live-dot" /> PORTFOLIO / 001 — BANGLADESH</div><h1>THE<br /><span>RUN</span><sup>01</sup></h1><p className="hero-name">Md. Shahriyar Ahmed</p><p className="hero-sub">Researcher <i>/</i> Engineer <i>/</i> Teacher</p><div className="hero-actions"><a className="start-link" href="#learn">Explore the track <ArrowDown size={16} /></a><span>SCROLL TO MOVE</span></div></div>
            <div className="hero-visual"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="visual-center"><span className="big-binary">B<span>0</span><b>1</b></span><span className="visual-caption">A SYSTEM IN MOTION</span></div><span className="visual-coordinate">24°52' N<br />90°43' E</span><span className="visual-index">FIG. 01 / THE RUNNER</span></div></div>
          <div className="hero-footer"><span>COMPUTER SCIENCE & ENGINEERING</span><span>NETROKONA UNIVERSITY, BANGLADESH</span><span>3RD YEAR <b>●</b></span></div>
        </section>

        {checkpoints.slice(1).map((title, index) => (
          <section id={title.toLowerCase()} ref={(node) => { sectionRefs.current[index + 1] = node; }} className={`checkpoint section-${index + 1}`} key={title}>
            <div className="section-marker"><span>0{index + 2}</span><i /></div><div className="section-main"><div className="section-topline"><span>CHECKPOINT / 0{index + 2}</span><span>BINARY ACADEMY <b>·</b> THE RUN</span></div><h2>{title}<sup>0{index + 2}</sup></h2><div className="placeholder-line"><span className="placeholder-bracket">[</span><p>[PLACEHOLDER]</p><span className="placeholder-bracket">]</span></div><div className="section-bottom"><span>CONTENT IN PROGRESS</span><a href={index === checkpoints.length - 2 ? "#start" : `#${checkpoints[index + 2].toLowerCase()}`} aria-label="Next checkpoint"><ArrowUpRight size={17} /></a></div></div><div className="side-code">0{index + 2} / 07</div>
          </section>
        ))}
      </div>
      <footer className="site-footer"><a className="brand" href="#start"><span className="brand-mark"><b>B</b><i>0</i><em>1</em></span><span className="brand-copy">BINARY<span>ACADEMY</span></span></a><span>END OF TRACK <b>—</b> KEEP MOVING</span><a href="#start" className="back-top">BACK TO START ↑</a></footer>
      <div className="progress-label" aria-hidden="true">RUN PROGRESS <b>{Math.round(progress * 100).toString().padStart(2, "0")}%</b></div>
    </main>
  );
};

export default Index;
