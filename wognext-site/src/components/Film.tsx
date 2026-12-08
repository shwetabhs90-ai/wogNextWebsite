import { useEffect, useRef, useState } from "react";

// The film is a print: ink and red on white, multiplied onto the paper so the white disappears.
// The film session delivers hero-wide (2:1) and hero-tall (3:4) into src/assets/film/, each as
// .mp4 and .webm with a .jpg poster. One of the two is chosen by width; until they exist the area
// stays empty: paper, with Adam's hand beside it.
const files = import.meta.glob<string>("../assets/film/hero-*.{mp4,webm,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
});
const pick = (name: string) => Object.entries(files).find(([path]) => path.endsWith(name))?.[1];
const SOURCES = {
  wide: { mp4: pick("hero-wide.mp4"), webm: pick("hero-wide.webm"), poster: pick("hero-wide.jpg") },
  tall: { mp4: pick("hero-tall.mp4"), webm: pick("hero-tall.webm"), poster: pick("hero-tall.jpg") },
};

function useMedia(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const set = () => setMatch(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, [query]);
  return match;
}

/**
 * The hero film: muted, looping, inline, poster first, paused off screen. One source by width.
 * Decorative here: the stage around it carries the description of the whole picture.
 */
export function Film() {
  const ref = useRef<HTMLVideoElement>(null);
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const tall = useMedia("(max-width: 640px)");
  const src = tall ? SOURCES.tall : SOURCES.wide;
  const hasVideo = Boolean(src.mp4 || src.webm) && !reduced;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    io.observe(video);
    return () => io.disconnect();
  }, [hasVideo, tall]);

  return (
    <div className="film" aria-hidden="true">
      {hasVideo ? (
        <video key={tall ? "tall" : "wide"} ref={ref} className="film-media" muted loop playsInline preload="metadata" poster={src.poster}>
          {src.webm && <source src={src.webm} type="video/webm" />}
          {src.mp4 && <source src={src.mp4} type="video/mp4" />}
        </video>
      ) : (
        src.poster && <img className="film-media" src={src.poster} alt="" />
      )}
    </div>
  );
}
