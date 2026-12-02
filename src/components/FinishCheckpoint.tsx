import { FormEvent, useState } from "react";
import { ArrowUpRight, Terminal } from "lucide-react";
import { safeHttpUrl } from "@/lib/safeUrl";

const confettiPieces = Array.from({ length: 34 }, (_, index) => ({ id: index, angle: Math.random() * 360, distance: 65 + Math.random() * 145, delay: Math.random() * 180, color: index % 2 ? "#19d5f2" : "#377bff" }));

export default function FinishCheckpoint({ profile, nextStop }: { profile: any; nextStop: string }) {
  const [command, setCommand] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (command.trim().toLowerCase() === "hire me") setUnlocked(true);
  };

  return <div className="finish-content">
    <div className="finish-line"><span>FINISH</span><i /><span>CONTINUE FORWARD</span></div>
    <p className="next-stop">Next stop: <b>{nextStop}</b></p>
    <div className="terminal-window">
      <div className="terminal-title"><span><i /><i /><i /></span><b><Terminal size={13} /> CONTACT / TERMINAL</b><span>01</span></div>
      <form className="terminal-form" onSubmit={submit}>
        <label htmlFor="terminal-command"><span className="terminal-prompt">visitor@binary-academy:~$</span> type <b>hire me</b> and press enter</label>
        <div className="terminal-entry"><span>›</span><input id="terminal-command" value={command} onChange={(event) => setCommand(event.target.value)} placeholder="type a command" autoComplete="off" /><button type="submit">ENTER ↵</button></div>
      </form>
      {unlocked && <div className="contact-reveal" aria-live="polite"><div className="confetti" aria-hidden="true">{confettiPieces.map((piece) => <i key={piece.id} style={{ "--angle": `${piece.angle}deg`, "--distance": `${piece.distance}px`, "--delay": `${piece.delay}ms`, "--piece-color": piece.color } as React.CSSProperties} />)}</div><span className="unlock-label">● CONTACT CHANNEL OPEN</span><a className="revealed-email" href={`mailto:${encodeURIComponent(profile.email)}`}>{profile.email}</a><div className="social-links"><a href={safeHttpUrl(profile.github_url) ?? "#"} target="_blank" rel="noreferrer">GITHUB <ArrowUpRight size={13} /></a><a href={safeHttpUrl(profile.linkedin_url) ?? "#"} target="_blank" rel="noreferrer">LINKEDIN <ArrowUpRight size={13} /></a></div></div>}
    </div>
    <a className="normal-email" href={`mailto:${encodeURIComponent(profile.email)}`}>Email directly: {profile.email} <ArrowUpRight size={14} /></a>
  </div>;
}
