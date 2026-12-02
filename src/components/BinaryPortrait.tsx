import { useEffect, useRef, useState } from "react";
import "./BinaryPortrait.css";

export function PortraitPhoto({ url, alt }: { url?: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  return url && !failed ? <img src={url} alt={alt} onError={() => setFailed(true)} /> : <span className="portrait-initials" role="img" aria-label={alt}>SA</span>;
}

export default function BinaryPortrait({ photoUrl, name }: { photoUrl?: string | null; name: string }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [touchReveal, setTouchReveal] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    setReady(false); setTouchReveal(false);
    if (!photoUrl || !visible) return;
    let cancelled = false;
    const image = new Image(); image.crossOrigin = "anonymous";
    image.onload = () => {
      if (cancelled) return;
      try {
        // Sample only 32×32 pixels once, not every frame. Luminance controls
        // cyan opacity; the threshold selects 0 or 1. No off-screen render loop.
        const sample = document.createElement("canvas"); sample.width = sample.height = 32;
        const ctx = sample.getContext("2d")!;
        const side = Math.min(image.width, image.height);
        ctx.drawImage(image, (image.width-side)/2, (image.height-side)/2, side, side, 0, 0, 32, 32);
        const pixels = ctx.getImageData(0, 0, 32, 32).data;
        const out = canvas.current?.getContext("2d"); if (!out) return;
        out.clearRect(0, 0, 256, 256); out.font = "8px monospace"; out.textAlign = "center";
        for (let y=0;y<32;y++) for(let x=0;x<32;x++) {
          const i=(y*32+x)*4; const light=(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722)/255;
          out.fillStyle=`rgba(25,213,242,${.12+light*.88})`; out.fillText(light>.5?"1":"0",x*8+4,y*8+7);
        }
        setReady(true);
      } catch { setReady(false); }
    };
    image.src = photoUrl;
    return () => { cancelled=true; image.onload=null; };
  }, [photoUrl, visible]);
  useEffect(() => {
    if (!visible || !ready || !matchMedia("(pointer: coarse)").matches) return;
    const timer=setTimeout(()=>setTouchReveal(true),1500);
    return ()=>clearTimeout(timer);
  }, [ready, visible]);
  return <div ref={root} className="binary-portrait" role="img" aria-label={name} onPointerMove={event=>{
    if(event.pointerType === "touch" || !spot.current || !counter.current) return;
    const rect=event.currentTarget.getBoundingClientRect();
    const x=(event.clientX-rect.left)*256/rect.width-90, y=(event.clientY-rect.top)*256/rect.height-90;
    // Move a fixed soft mask, then counter-translate its image: only transforms
    // change, so the photograph stays still beneath the moving spotlight.
    spot.current.style.transform=`translate(${x}px,${y}px)`;
    counter.current.style.transform=`translate(${-x}px,${-y}px)`;
    spot.current.style.opacity="1";
  }} onPointerLeave={()=>{if(spot.current)spot.current.style.opacity="0";}}>
    <span className="portrait-initials">SA</span>
    <canvas ref={canvas} width={256} height={256} className="portrait-binary" style={{opacity:ready?1:0}} aria-hidden="true" />
    {ready && <><div className="portrait-full" style={{opacity:touchReveal?1:0}}><PortraitPhoto url={photoUrl} alt="" /></div><div ref={spot} className="portrait-spot"><div ref={counter} className="portrait-counter"><PortraitPhoto url={photoUrl} alt="" /></div></div></>}
  </div>;
}
