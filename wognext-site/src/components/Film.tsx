import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { MachineHand } from "../figures/MachineHand";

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
// Development only, until the film lands: a first frame from the film session's checks, if one has
// been copied to public/dev-film/ (never committed).
const DEV_POSTER = import.meta.env.DEV && !SOURCES.wide.poster ? "/dev-film/hero-wide.jpg" : undefined;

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

type Props = { still?: boolean; generate: { on: boolean; ms: number; instant: boolean }; onReady?: () => void };

/**
 * The hero film. It never plays by itself: the hero holds it on frame 0, then drives it
 * (docs/HERO-STORYBOARD.md). The machine's hand is generated into being from its first frame and then
 * drawn from the video on one surface (MachineHand), so the meeting's wave carries it. Under reduced
 * motion it shows its poster only.
 */
export const Film = forwardRef<HTMLVideoElement | null, Props>(function Film({ still = false, generate, onReady }, ref) {
  const small = useMedia("(max-width: 640px)");
  const src = small && (SOURCES.small.mp4 || SOURCES.small.webm) ? SOURCES.small : SOURCES.wide;
  const poster = src.poster ?? DEV_POSTER;
  const hasVideo = Boolean(src.mp4 || src.webm) && !still;
  const video = useRef<HTMLVideoElement>(null);
  useImperativeHandle(ref, () => video.current as HTMLVideoElement, []);
  const [drawn, setDrawn] = useState(false);
  const onLive = useCallback((live: boolean) => setDrawn(live), []);
  const generated = !still && Boolean(hasVideo || poster);
  // Nothing to generate (no film yet, or reduced motion): nothing for the hero's clock to wait for
  useEffect(() => {
    if (!generated) onReady?.();
  }, [generated, onReady]);
  return (
    <div className="film" data-drawn={drawn || undefined} aria-hidden="true">
      {hasVideo && (
        <video key={small ? "sm" : "wide"} ref={video} className="film-media" muted loop playsInline preload="auto" poster={src.poster}>
          {src.webm && <source src={src.webm} type="video/webm" />}
          {src.mp4 && <source src={src.mp4} type="video/mp4" />}
        </video>
      )}
      {still
        ? poster && <img className="film-media" src={poster} alt="" />
        : generated && <MachineHand video={video} poster={poster} generate={generate} onLive={onLive} onReady={onReady} />}
    </div>
  );
});
