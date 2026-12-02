import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PortraitPhoto } from "@/components/BinaryPortrait";

export default function ProfilePhotoUpload({ url, onChange }: { url?: string; onChange: (url: string | null) => void }) {
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const [offset, setOffset] = useState(50);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!source || !canvas.current) return;
    const side = Math.min(source.width, source.height);
    // Crop the original into a bounded 512px square; slider selects its position.
    canvas.current.getContext("2d")?.drawImage(source, (source.width-side)*offset/100, (source.height-side)*offset/100, side, side, 0, 0, 512, 512);
  }, [source, offset]);
  const upload = async () => {
    if (!canvas.current) return;
    setBusy(true);
    try {
      const blob = await new Promise<Blob | null>(resolve => canvas.current!.toBlob(resolve,"image/webp",.85));
      if (!blob || blob.type !== "image/webp" || blob.size > 1048576) throw new Error("Could not create a WebP below 1 MB.");
      const path = "portraits/"+crypto.randomUUID()+".webp";
      const {error}=await supabase.storage.from("portfolio-assets").upload(path,blob,{contentType:"image/webp"});
      if(error) throw error;
      const publicUrl=supabase.storage.from("portfolio-assets").getPublicUrl(path).data.publicUrl;
      const {error:saveError}=await supabase.from("profile").update({photo_url:publicUrl}).eq("id",true);
      if(saveError) { await supabase.storage.from("portfolio-assets").remove([path]); throw saveError; }
      onChange(publicUrl); setSource(null); toast.success("Photo saved");
    } catch(error) { toast.error(error instanceof Error ? error.message : "Photo upload failed"); }
    finally {setBusy(false);}
  };
  const remove = async () => {
    if (!window.confirm("Delete this profile photo?")) return;
    setBusy(true);
    try {
      const {error}=await supabase.from("profile").update({photo_url:null}).eq("id",true);
      if(error) throw error;
      onChange(null);
      const prefix=supabase.storage.from("portfolio-assets").getPublicUrl("").data.publicUrl;
      if(url?.startsWith(prefix)) {
        const {error:storageError}=await supabase.storage.from("portfolio-assets").remove([decodeURIComponent(url.slice(prefix.length))]);
        if(storageError) toast.error("Photo removed from profile, but stored file could not be deleted.");
      }
      toast.success("Photo removed");
    } catch {toast.error("Could not remove photo");} finally {setBusy(false);}
  };
  return <div className="my-5 flex w-full flex-col gap-4 rounded-xl border border-cyan-800 p-4">
    <div className="h-24 w-24 overflow-hidden rounded-full [&_img]:h-full [&_img]:w-full [&_img]:object-cover"><PortraitPhoto url={url} alt="Current profile photo" /></div>
    <label className="text-sm text-cyan-100">Choose photo (PNG, JPEG or WebP, maximum 1 MB)
      <input className="mt-2 block w-full text-sm" disabled={busy} type="file" accept="image/png,image/jpeg,image/webp" onChange={async event=>{
        const file=event.target.files?.[0]; event.target.value=""; if(!file)return;
        if(file.size>1048576 || !["image/png","image/jpeg","image/webp"].includes(file.type)){toast.error("Choose a supported image no larger than 1 MB.");return;}
        const local=URL.createObjectURL(file); const image=new Image();
        image.onload=()=>{URL.revokeObjectURL(local);setSource(image);setOffset(50);};
        image.onerror=()=>{URL.revokeObjectURL(local);toast.error("Cannot read this image");};image.src=local;
      }} />
    </label>
    {source && <><canvas ref={canvas} width={512} height={512} className="h-48 w-48 rounded-xl" /><label className="text-sm">Square crop position<input className="block w-full" type="range" min="0" max="100" value={offset} onChange={e=>setOffset(Number(e.target.value))} /></label><div className="flex gap-3"><button type="button" className="admin-primary-button" disabled={busy} onClick={upload}>{busy?"Uploading…":"Save cropped WebP"}</button><button type="button" className="admin-secondary-button" disabled={busy} onClick={()=>setSource(null)}>Cancel</button></div></>}
    {url && <button type="button" className="admin-secondary-button" disabled={busy} onClick={remove}>Delete photo</button>}
  </div>;
}
