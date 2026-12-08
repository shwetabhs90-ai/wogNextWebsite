import { TOOLS } from "../content";

export function Tools() {
  return (
    <div className="container tools">
      <p className="label">{TOOLS.label}</p>
      <ul className="tools-list">
        {TOOLS.items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
