import { forwardRef, useEffect, useState } from "react";

// The film is a print: ink and red on white, multiplied onto the paper so the white disappears.
// The film session delivers hero-wide (2.5:1, 2700×1080) and hero-wide-sm (1200×480, under 640 px)
// into src/assets/film/, each as .mp4 and .webm with a .jpg poster (frame 0). Until they exist the
// area stays empty: paper, with Adam's hand beside it.
const files = import.meta.glob<string>("../assets/film/hero-wide*.{mp4,webm,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
});
const pick = (name: string) => Object.entries(files).find(([path]) => path.endsWith(`/${name}`))?.[1];
const SOURCES = {
  wide: { mp4: pick("hero-wide.mp4"), webm: pick("hero-wide.webm"), poster: pick("hero-wide.jpg") },
  small: { mp4: pick("hero-wide-sm.mp4"), webm: pick("hero-wide-sm.webm"), poster: pick("hero-wide-sm.jpg") },
};
export const FILM_EXISTS = Boolean(SOURCES.wide.mp4 || SOURCES.wide.webm);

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
 * The hero film. It never plays by itself: the hero holds it on frame 0, then drives it
 * (DIRECTION.md, the storyboard). Under reduced motion it shows its poster only.
 */
export const Film = forwardRef<HTMLVideoElement, { still?: boolean }>(function Film({ still = false }, ref) {
  const small = useMedia("(max-width: 640px)");
  const src = small && (SOURCES.small.mp4 || SOURCES.small.webm) ? SOURCES.small : SOURCES.wide;
  const hasVideo = Boolean(src.mp4 || src.webm) && !still;
  return (
    <div className="film" aria-hidden="true">
      {hasVideo ? (
        <video key={small ? "sm" : "wide"} ref={ref} className="film-media" muted loop playsInline preload="auto" poster={src.poster}>
          {src.webm && <source src={src.webm} type="video/webm" />}
          {src.mp4 && <source src={src.mp4} type="video/mp4" />}
        </video>
      ) : (
        src.poster && <img className="film-media" src={src.poster} alt="" />
      )}
    </div>
  );
});
