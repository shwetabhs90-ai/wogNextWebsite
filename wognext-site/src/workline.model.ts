// The example team (DIRECTION.md v3, How it works). The single source for every number in the
// work line figure, the step panel and the figure's readout.

export type Task = { name: string; now: number; after: number; tool: string };

export const TASKS: Task[] = [
  { name: "Weekly sales report", now: 8, after: 2, tool: "Copilot in Excel" },
  { name: "Meeting notes and actions", now: 12, after: 4, tool: "Copilot in Teams" },
  { name: "Customer email replies", now: 15, after: 7, tool: "Copilot in Outlook" },
  { name: "Invoice data entry", now: 10, after: 3, tool: "Power Automate" },
  { name: "First drafts of proposals", now: 9, after: 4, tool: "ChatGPT or Claude" },
  { name: "Policy and contract lookups", now: 6, after: 2, tool: "Copilot in Word" },
];

export const TEAM_SIZE = 25;

export const saved = (t: Task) => t.now - t.after;

export const TOTAL_NOW = TASKS.reduce((sum, t) => sum + t.now, 0); // 60
export const TOTAL_AFTER = TASKS.reduce((sum, t) => sum + t.after, 0); // 22
export const TOTAL_SAVED = TOTAL_NOW - TOTAL_AFTER; // 38

/** Biggest saving first; ties keep the order of the team's week. */
export const RANKED: Task[] = [...TASKS].sort((a, b) => saved(b) - saved(a));

/** The readout for a tray at a station: "Weekly sales report  8 h → 2 h". */
export const trayReadout = (t: Task) => `${t.name}  ${t.now} h → ${t.after} h`;
