import { forwardRef, useSyncExternalStore } from "react";
import { filmLevelsTable } from "../figures/HandsCanvas";

// The film is a print: ink and red on white. In motion it is drawn by the hands canvas
// (src/figures/HandsCanvas.tsx), which multiplies it onto the paper; the <video> here only feeds it.
// scripts/film-encode.sh writes it into src/assets/film/ at two widths (2.5:1): hero-<width>.av1.mp4,
// hero-<width>.hevc.mp4 (Safari without an AV1 decoder) and a .jpg poster (frame 0), plus hero-1280.h264.mp4
// as the last resort for older browsers.
const files = import.meta.glob<string>("../assets/film/hero-*.{mp4,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
});
const pick = (name: string) => Object.entries(files).find(([path]) => path.endsWith(`/${name}`))?.[1];

const WIDTHS = [1280, 2160] as const;
type Width = (typeof WIDTHS)[number];
// Each file's own AV1 level (ffprobe), so a browser only says yes to what it can decode
const AV1: Record<Width, string> = { 1280: "av01.0.04M.08", 2160: "av01.0.08M.08" };
const SOURCES = Object.fromEntries(
  WIDTHS.map((w) => [
    w,
    {
      av1: pick(`hero-${w}.av1.mp4`),
      hevc: pick(`hero-${w}.hevc.mp4`),
      poster: pick(`hero-${w}.jpg`),
    },
  ]),
) as Record<Width, { av1?: string; hevc?: string; poster?: string }>;
const H264 = pick("hero-1280.h264.mp4");
export const FILM_EXISTS = Boolean(SOURCES[2160].av1 || SOURCES[2160].hevc);

/* Which width. Video keeps colour at half its width, and the red wires are a pixel or two wide, so a file
   must be about twice as wide as the film is drawn or the red goes faint: the smallest width whose colour
   covers the film's box in device pixels, at most 2x (the hands canvas draws at most 2x). The box is
   --film-w in hero.css: --hand-len / --robot-hand of the band's width, 22.75 % / 0.416 on wide screens and
   34.2 % / 0.416 under 640 px. A phone 390 px wide draws it 641 px wide (the 1280), a 1440 laptop at 2x
   1575 (the 2160). The film only ever swaps up (a window made larger), never down, so making a window
   smaller never reloads it. */
const share = (w: number) => (w <= 640 ? 0.342 : 0.2275) / 0.416;
function fits(): Width {
  const need = share(window.innerWidth) * window.innerWidth * Math.min(2, window.devicePixelRatio || 1);
  return WIDTHS.find((w) => w / 2 >= need * 0.9) ?? 2160;
}
let width: Width | null = null;
const snapshot = (): Width => (width ??= fits());
function subscribe(changed: () => void) {
  const grow = () => {
    const next = fits();
    if (next > snapshot()) {
      width = next;
      changed();
    }
  };
  window.addEventListener("resize", grow);
  return () => window.removeEventListener("resize", grow);
}

/** Which film to use. `small` changes whenever the film swaps to another width: the hero re-binds to the new <video> on it. */
export function useFilm() {
  const w = useSyncExternalStore(subscribe, snapshot, () => 1600 as Width);
  const src = SOURCES[w];
  return { small: w, width: w, src, poster: src.poster, hasVideo: Boolean(src.av1 || src.hevc || H264) };
}

/**
 * The film's box. In motion it holds the <video> that feeds the hands canvas (never shown itself);
 * when still (reduced motion, Save-Data) it shows the poster, and no video is loaded at all.
 */
export const Film = forwardRef<HTMLVideoElement | null, { still: boolean }>(function Film({ still }, ref) {
  const { width: w, src, poster, hasVideo } = useFilm();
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
            <video key={w} ref={ref} className="film-media film-feed" muted loop playsInline preload="auto">
              {src.av1 && <source src={src.av1} type={`video/mp4; codecs="${AV1[w]}"`} />}
              {src.hevc && <source src={src.hevc} type='video/mp4; codecs="hvc1"' />}
              {H264 && <source src={H264} type="video/mp4" />}
            </video>
          )}
    </div>
  );
});
