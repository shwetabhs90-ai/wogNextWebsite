import type { SVGProps } from "react";

/**
 * The UI glyphs: flat, monoline, on a 16 px grid, a 1.25 px stroke with square ends, in the text's colour.
 * Arrowheads are narrow and sharp, as on a technical drawing. Straight strokes sit on half pixels so they print crisp at 1x. The stroke stays 1.25 px at any size
 * (non-scaling), so a glyph drawn smaller beside a mono label keeps the set's weight.
 *
 * Class hooks for motion: the plus's upright bar is `.icon-plus-v` (the FAQ turns it flat), and the check
 * carries pathLength 1 so it can be drawn with a dash offset.
 */
const GLYPHS = {
  "arrow-right": (
    <>
      <path d="M2.5 8.5h10" />
      <path d="M9 6l4 2.5L9 11" />
    </>
  ),
  "arrow-up": (
    <>
      <path d="M8.5 14V4.5" />
      <path d="M6 8l2.5-4L11 8" />
    </>
  ),
  plus: (
    <>
      <path d="M3 8.5h11" />
      <path className="icon-plus-v" d="M8.5 3v11" />
    </>
  ),
  minus: <path d="M3 8.5h11" />,
  // Ruled lines on a sheet, the last one short, as a list of contents reads
  menu: <path d="M2.5 4.5h11M2.5 8.5h11M2.5 12.5h7" />,
  close: <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />,
  // Two sheets: the copy in front, the original's edge behind it
  copy: (
    <>
      <path d="M5.5 4.5v-2h8v8h-2" />
      <path d="M2.5 5.5h8v8h-8z" />
    </>
  ),
  check: <path d="M3 8.5l3 3 7-7.5" pathLength={1} />,
  // A sheet with its corner opened, and the way out
  external: (
    <>
      <path d="M12.5 9.5v4h-10v-10h4" />
      <path d="M9.5 2.5h4v4M13.5 2.5l-6 6" />
    </>
  ),
  mail: (
    <>
      <path d="M2.5 4.5h11v8h-11z" />
      <path d="M2.5 4.5l5.5 4.5 5.5-4.5" />
    </>
  ),
  // A sheet with its top corner folded over, and two rules of writing
  sheet: (
    <>
      <path d="M3.5 2.5h6l3 3v8h-9z" />
      <path d="M9.5 2.5v3h3" />
      <path d="M5.5 7.5h5M5.5 10.5h3" />
    </>
  ),
  // A handset: the earpiece, the grip and the mouthpiece, its back one arc
  handset: <path d="M2.5 4l3-1.5 2 3.5-1.5 1.5c.7 1.3 1.7 2.3 3 3L10.5 9l3.5 2-1.5 3A11 11 0 0 1 2.5 4z" />,
} as const;

export type IconName = keyof typeof GLYPHS;
export const ICON_NAMES = Object.keys(GLYPHS) as IconName[];

type IconProps = Omit<SVGProps<SVGSVGElement>, "name"> & {
  name: IconName;
  /** CSS px; the grid is 16 */
  size?: number;
  /** A label for a glyph that stands alone; without one the glyph is decoration and hidden from readers */
  title?: string;
};

export function Icon({ name, size = 16, title, className, ...rest }: IconProps) {
  return (
    <svg
      className={["icon", `icon-${name}`, className].filter(Boolean).join(" ")}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="square"
      strokeLinejoin="miter"
      vectorEffect="non-scaling-stroke"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...rest}
    >
      {GLYPHS[name]}
    </svg>
  );
}
