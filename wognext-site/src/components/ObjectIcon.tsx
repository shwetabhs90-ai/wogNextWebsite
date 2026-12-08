import { OBJECT_ICONS } from "./object-icon-art";

/**
 * The object icons: tiny isometric objects on a 24 px grid, drawn by scripts/object-icons.py with the
 * camera every figure on the page shares. Faces are paper, edges ink. The part with class `signal` turns red in the active state only.
 */
export type ObjectIconName = keyof typeof OBJECT_ICONS;

export function ObjectIcon({ name, className }: { name: ObjectIconName; className?: string }) {
  return (
    <svg
      className={["object-icon", className].filter(Boolean).join(" ")}
      width={24}
      height={24}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      {OBJECT_ICONS[name]}
    </svg>
  );
}
