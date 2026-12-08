import { forwardRef, useEffect, useState } from "react";
import { filmLevelsTable } from "../figures/HandsCanvas";

// The film is a print: ink and red on white. In motion it is drawn by the hands canvas
// (src/figures/HandsCanvas.tsx), which multiplies it onto the paper; the <video> here only feeds it.
// The film session delivers hero-wide (2.5:1, 2700×1080) and hero-wide-sm (1200×480, under 640 px)
// into src/assets/film/, each as .mp4 and .webm with a .jpg poster (frame 0).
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

/** Which film to use: the small one under 640 px. */
export function useFilm() {
  const small = useMedia("(max-width: 640px)");
  const src = small && (SOURCES.small.mp4 || SOURCES.small.webm) ? SOURCES.small : SOURCES.wide;
  return { small, src, poster: src.poster, hasVideo: Boolean(src.mp4 || src.webm) };
}

/**
 * The film's box. In motion it holds the <video> that feeds the hands canvas (never shown itself);
 * when still (reduced motion, Save-Data) it shows the poster, and no video is loaded at all.
 */
export const Film = forwardRef<HTMLVideoElement | null, { still: boolean }>(function Film({ still }, ref) {
  const { small, src, poster, hasVideo } = useFilm();
  return (
    <div className="film" aria-hidden="true">
      {still
        ? poster && (
            <>
              {/* the same levels the hands canvas puts on the film (FILM_LEVELS), for the poster */}
              <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
                <filter id="film-levels" colorInterpolationFilters="sRGB">
                  <feComponentTransfer>
                    <feFuncR type="table" tableValues={filmLevelsTable()} />
                    <feFuncG type="table" tableValues={filmLevelsTable()} />
                    <feFuncB type="table" tableValues={filmLevelsTable()} />
                  </feComponentTransfer>
                </filter>
              </svg>
              <img className="film-media" src={poster} alt="" style={{ filter: "url(#film-levels)" }} />
            </>
          )
        : hasVideo && (
            <video key={small ? "sm" : "wide"} ref={ref} className="film-media film-feed" muted loop playsInline preload="auto">
              {src.webm && <source src={src.webm} type="video/webm" />}
              {src.mp4 && <source src={src.mp4} type="video/mp4" />}
            </video>
          )}
    </div>
  );
});
