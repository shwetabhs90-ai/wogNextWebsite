import { useEffect, useRef, useState } from "react";

// The film session delivers hero.mp4, hero.webm and hero-poster.jpg into src/assets/film/.
// Until they exist, the plate stays empty and dark.
const files = import.meta.glob<string>("../assets/film/hero*.{mp4,webm,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
});
const pick = (ext: string) => Object.entries(files).find(([path]) => path.endsWith(ext))?.[1];
const MP4 = pick(".mp4");
const WEBM = pick(".webm");
const POSTER = pick(".jpg");

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const set = () => setReduced(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  return reduced;
}

/** The hero film: muted, looping, inline, poster first, paused off screen. */
export function Film({ label }: { label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const hasVideo = Boolean(MP4 || WEBM) && !reduced;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    io.observe(video);
    return () => io.disconnect();
  }, [hasVideo]);

  return (
    <div className="film" role="img" aria-label={label}>
      {hasVideo ? (
        <video ref={ref} className="film-media" muted loop playsInline preload="metadata" poster={POSTER}>
          {WEBM && <source src={WEBM} type="video/webm" />}
          {MP4 && <source src={MP4} type="video/mp4" />}
        </video>
      ) : (
        POSTER && <img className="film-media" src={POSTER} alt="" />
      )}
    </div>
  );
}
