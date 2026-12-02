import { useEffect, useState } from "react";
import { ArrowDown, ArrowUpRight, Menu } from "lucide-react";

const checkpoints = ["Start", "Learn", "Build", "Research", "Compete", "Teach", "Finish"];

const Index = () => {
  const [progress, setProgress] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const runnerY = 34 + progress * 91.5;

  return (
    <main className="run-page min-h-screen overflow-hidden">
      <header className="site-header">
        <a className="brand" href="#start" aria-label="Binary Academy home">
          <span className="brand-mark"><b>B</b><i>0</i><em>1</em></span>
          <span className="brand-copy">BINARY<span>ACADEMY</span></span>
        </a>
        <span className="header-note">A PERSONAL RUN / 2025</span>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation"><Menu size={20} /></button>
        <nav className={menuOpen ? "top-nav open" : "top-nav"}>
          {checkpoints.map((item) => <a key={item} href={`#${item.toLowerCase()}`} onClick={() => setMenuOpen(false)}>{item}</a>)}
        </nav>
      </header>

      <div className="track-rail" aria-hidden="true">
        <svg className="track-svg" viewBox="0 0 180 1000" preserveAspectRatio="none">
          <path className="track-base" d="M90 0 C90 55 24 48 24 112 S156 175 156 238 S24 302 24 365 S156 430 156 492 S24 555 24 620 S156 680 156 746 S24 810 24 874 S90 940 90 1000" />
          <path className="track-progress" pathLength="1000" style={{ strokeDashoffset: `${1000 - progress * 1000}` }} d="M90 0 C90 55 24 48 24 112 S156 175 156 238 S24 302 24 365 S156 430 156 492 S24 555 24 620 S156 680 156 746 S24 810 24 874 S90 940 90 1000" />
        </svg>
        <div className="runner-token" style={{ top: `${runnerY}%` }}>1</div>
      </div>

      <div className="track-content">
        <section id="start" className="checkpoint hero-checkpoint">
          <div className="hero-grid">
            <div className="hero-copy">
              <div className="eyebrow"><span className="live-dot" /> PORTFOLIO / 001 — BANGLADESH</div>
              <h1>THE<br /><span>RUN</span><sup>01</sup></h1>
              <p className="hero-name">Md. Shahriyar Ahmed</p>
              <p className="hero-sub">Researcher <i>/</i> Engineer <i>/</i> Teacher</p>
              <div className="hero-actions"><a className="start-link" href="#learn">Explore the track <ArrowDown size={16} /></a><span>SCROLL TO MOVE</span></div>
            </div>
            <div className="hero-visual">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="visual-center"><span className="big-binary">B<span>0</span><b>1</b></span><span className="visual-caption">A SYSTEM IN MOTION</span></div>
              <span className="visual-coordinate">24°52' N<br />90°43' E</span>
              <span className="visual-index">FIG. 01 / THE RUNNER</span>
            </div>
          </div>
          <div className="hero-footer"><span>COMPUTER SCIENCE & ENGINEERING</span><span>NETROKONA UNIVERSITY, BANGLADESH</span><span>3RD YEAR <b>●</b></span></div>
        </section>

        {checkpoints.slice(1).map((title, index) => (
          <section id={title.toLowerCase()} className={`checkpoint section-${index + 1}`} key={title}>
            <div className="section-marker"><span>0{index + 2}</span><i /></div>
            <div className="section-main">
              <div className="section-topline"><span>CHECKPOINT / 0{index + 2}</span><span>BINARY ACADEMY <b>·</b> THE RUN</span></div>
              <h2>{title}<sup>0{index + 2}</sup></h2>
              <div className="placeholder-line"><span className="placeholder-bracket">[</span><p>[PLACEHOLDER]</p><span className="placeholder-bracket">]</span></div>
              <div className="section-bottom"><span>CONTENT IN PROGRESS</span><a href={index === checkpoints.length - 2 ? "#start" : `#${checkpoints[index + 2].toLowerCase()}`} aria-label="Next checkpoint"><ArrowUpRight size={17} /></a></div>
            </div>
            <div className="side-code">0{index + 2} / 07</div>
          </section>
        ))}
      </div>

      <footer className="site-footer"><a className="brand" href="#start"><span className="brand-mark"><b>B</b><i>0</i><em>1</em></span><span className="brand-copy">BINARY<span>ACADEMY</span></span></a><span>END OF TRACK <b>—</b> KEEP MOVING</span><a href="#start" className="back-top">BACK TO START ↑</a></footer>
      <div className="progress-label" aria-hidden="true">RUN PROGRESS <b>{Math.round(progress * 100).toString().padStart(2, "0")}%</b></div>
    </main>
  );
};

export default Index;
