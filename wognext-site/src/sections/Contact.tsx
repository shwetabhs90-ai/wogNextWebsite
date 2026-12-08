import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ButtonLink } from "../components/Button";
import { Icon } from "../components/Icon";
import { ObjectIcon, type ObjectIconName } from "../components/ObjectIcon";
import { Section, SectionHead } from "../components/Section";
import { CONTACT, EMAIL } from "../content";
import { BEAT } from "../motion";
import { useArrival } from "../useArrival";

// The object beside each option and step, in the order CONTACT lists them: the options echo the Services
// figures (typewriter, balance, gear train); the steps are what travels (the email, the reply, the call)
const INTEREST_ICONS: ObjectIconName[] = ["training", "consulting", "transformation", "unsure"];
const STEP_ICONS: ObjectIconName[] = ["send", "reply", "call"];

type Props = { draft: { text: string; at: number } | null };

type Brief = { name: string; company: string; interest: string[]; message: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Today on the visitor's own clock, printed "8 Dec 2026" (the label style sets it in capitals) */
function printedToday() {
  const d = new Date();
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { iso, text: `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` };
}

/* The brief's number: which brief this is for this visitor, 1 on a first visit. Kept in the browser as a
   bare integer (nothing about the visitor); where storage is refused it simply stays 1. */
const BRIEF_KEY = "wognext.brief";
function readBriefNo() {
  try {
    const n = Number.parseInt(localStorage.getItem(BRIEF_KEY) ?? "", 10);
    return Number.isInteger(n) && n > 0 && n < 1000 ? n : 1;
  } catch {
    return 1;
  }
}
function storeBriefNo(n: number) {
  try {
    localStorage.setItem(BRIEF_KEY, String(n));
  } catch {
    /* private mode or storage off: the number just doesn't carry over */
  }
}

function compose(f: Brief) {
  const who = f.company ? `${f.name || "Someone"} at ${f.company}` : f.name || "the WogNext site";
  const subject = `Enquiry from ${who}`;
  const body = [
    `Name: ${f.name}`,
    `Company: ${f.company}`,
    `Interested in: ${f.interest.join(", ") || "not chosen yet"}`,
    "",
    f.message,
  ].join("\n");
  const q = (pairs: Record<string, string>) => new URLSearchParams(pairs).toString().replace(/\+/g, "%20");
  return {
    gmail: `https://mail.google.com/mail/?${q({ view: "cm", fs: "1", to: EMAIL, su: subject, body })}`,
    outlook: `https://outlook.office.com/mail/deeplink/compose?${q({ to: EMAIL, subject, body })}`,
    app: `mailto:${EMAIL}?${q({ subject, body })}`,
  };
}

export function Contact({ draft }: Props) {
  const ids = { name: useId(), company: useId(), message: useId() };
  // "What happens next" plays as a sequence when it arrives: 01, 02, 03 ink in one after another.
  const [nextList, nextArrival] = useArrival<HTMLOListElement>();
  const [form, setForm] = useState<Brief>({ name: "", company: "", interest: [], message: "" });
  const [today] = useState(printedToday);
  // A send with something in it stamps this brief "Drafted"; coming back to the page from the mail app
  // turns a fresh sheet, the number rolling up by one.
  const [briefNo, setBriefNo] = useState(() => (typeof window === "undefined" ? 1 : readBriefNo()));
  const [drafted, setDrafted] = useState(false);
  const [rolled, setRolled] = useState(false);
  const [sent, setSent] = useState<keyof typeof CONTACT.sent | null>(null);
  const [fromCalc, setFromCalc] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const [traced, setTraced] = useState(0); // the hand-over (draft.at) whose trace has been seen
  // An empty brief: the first send draws line 01 in red and puts the visitor there. Nothing is blocked: a
  // second send, or any typing, goes through as normal.
  const [guard, setGuard] = useState(false);
  const guarded = useRef(false);
  const guardTimer = useRef(0);
  const nameRef = useRef<HTMLInputElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLAnchorElement>(null);
  const copyTimer = useRef(0);

  // The Savings button writes its numbers into the message; the visitor can edit them.
  useEffect(() => {
    if (!draft) return;
    setForm((f) => ({ ...f, message: draft.text }));
    setFromCalc(true);
    // The page has already scrolled here; take the visitor to the first field without a second jump.
    nameRef.current?.focus({ preventScroll: true });
  }, [draft]);

  // The red trace and "from the calculator" wait until the writing lines are at least half in view, then
  // two beats more: on a phone the jump lands on field 01, and the lines are still below the fold.
  useEffect(() => {
    const el = linesRef.current;
    if (!draft || !el) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || timer) return;
        timer = window.setTimeout(() => setTraced(draft.at), 2 * BEAT);
        io.disconnect();
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [draft]);
  const seen = fromCalc && draft !== null && traced === draft.at;

  // The ruled message grows a whole rule at a time, from 5 to 10, so its text stays on the lines; past 10 it
  // scrolls with them. Measured at one row, so deleting shrinks it again.
  useLayoutEffect(() => {
    const el = messageRef.current;
    if (!el) return;
    const step = parseFloat(getComputedStyle(el).lineHeight);
    const pad = parseFloat(getComputedStyle(el).paddingTop);
    el.style.setProperty("--rows", "1");
    const need = Math.ceil((el.scrollHeight - pad) / step);
    el.style.setProperty("--rows", String(Math.min(10, Math.max(5, need))));
  }, [form.message]);

  const update = (key: "name" | "company" | "message") => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setSent(null);
    setGuard(false);
    if (key === "message") setFromCalc(false);
  };
  const toggle = (option: string) => () => {
    setForm((f) => ({
      ...f,
      interest: f.interest.includes(option) ? f.interest.filter((o) => o !== option) : [...f.interest, option],
    }));
    setSent(null);
  };
  const links = compose(form);
  const empty = !form.name.trim() && !form.company.trim() && !form.message.trim() && form.interest.length === 0;
  const send = (way: keyof typeof CONTACT.sent) => (e: { preventDefault: () => void }) => {
    if (empty && !guarded.current) {
      guarded.current = true;
      e.preventDefault();
      setGuard(true);
      nameRef.current?.focus();
      window.clearTimeout(guardTimer.current);
      guardTimer.current = window.setTimeout(() => setGuard(false), 6 * BEAT); // the red returns to ink
      return;
    }
    setGuard(false);
    setSent(way);
    if (!empty) {
      setDrafted(true);
      storeBriefNo(briefNo + 1);
    }
  };
  useEffect(() => {
    if (!drafted) return;
    let away = false;
    const leave = () => {
      if (document.visibilityState === "hidden" || !document.hasFocus()) away = true;
    };
    const back = () => {
      if (!away || document.visibilityState !== "visible") return;
      setBriefNo((n) => n + 1);
      setRolled(true);
      setDrafted(false);
    };
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("blur", leave);
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, [drafted]);
  const [briefBefore, briefAfter] = CONTACT.brief.split("{n}");
  useEffect(() => () => window.clearTimeout(guardTimer.current), []);

  // Copy the address; where the clipboard is refused, select it so the visitor can copy it by hand.
  const copy = async () => {
    window.clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopyState("copied");
      copyTimer.current = window.setTimeout(() => setCopyState("idle"), 2000);
    } catch {
      const el = emailRef.current;
      const selection = window.getSelection();
      if (el && selection) {
        const range = document.createRange();
        range.selectNodeContents(el);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setCopyState("manual");
      copyTimer.current = window.setTimeout(() => setCopyState("idle"), 4000);
    }
  };
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
  const copyLabel =
    copyState === "copied" ? CONTACT.copied : copyState === "manual" ? (mac ? CONTACT.copyByHandMac : CONTACT.copyByHand) : CONTACT.copy;

  return (
    <Section id="contact" labelledBy="contact-title">
      <div className="grid contact">
        <div className="contact-side">
          <SectionHead eyebrow={CONTACT.name} title={CONTACT.title} titleId="contact-title" lead={CONTACT.lead} className="contact-head" />

          <div className="contact-next">
            <h3 className="label">{CONTACT.nextLabel}</h3>
            <ol ref={nextList} className="next-list" data-arrival={nextArrival}>
              {CONTACT.next.map((step, i) => (
                <li key={step.n} className="small" style={{ ["--i" as string]: i }}>
                  <span className="number next-n">
                    <span>{step.n}</span>
                    <span>
                      <ObjectIcon name={STEP_ICONS[i]} />
                    </span>
                  </span>
                  <span>{step.text}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="contact-direct">
            <h3 className="label">{CONTACT.emailLabel}</h3>
            <p className="contact-address">
              <a ref={emailRef} className="contact-email draw-line" href={`mailto:${EMAIL}`}>
                {EMAIL}
              </a>
              {/* Every label sits in one grid cell, so the button keeps the widest one's width and nothing
                  beside it moves; copied, a small pen tick draws in front (2 beats) */}
              <button type="button" className="label copy-link" data-state={copyState} onClick={copy}>
                <Icon name="check" size={12} className="copy-tick" />
                <span className="copy-stack">
                  <span className="draw-line">{copyLabel}</span>
                  {[CONTACT.copy, CONTACT.copied, mac ? CONTACT.copyByHandMac : CONTACT.copyByHand].map((t) => (
                    <span key={t} className="copy-size" aria-hidden="true">
                      {t}
                    </span>
                  ))}
                </span>
              </button>
            </p>
            <span className="visually-hidden" role="status">
              {copyState === "idle" ? "" : copyLabel}
            </span>
          </div>
        </div>

        {/* The brief: a form printed on the paper, framed by a double hairline (DIRECTION.md, Contact) */}
        <form className="brief cap-aligned" aria-label={CONTACT.briefName} onSubmit={(e) => e.preventDefault()}>
          <div className="label brief-top">
            <span>
              {briefBefore}
              <span className="brief-no">
                <span key={briefNo} className="brief-no-digits" data-rolled={rolled || undefined}>
                  {String(briefNo).padStart(3, "0")}
                </span>
              </span>
              {briefAfter}
            </span>
            <span className="brief-dated">
              {drafted && <span className="brief-stamp">{CONTACT.drafted}</span>}
              <time dateTime={today.iso}>{today.text}</time>
            </span>
          </div>

          <div className="brief-pair">
            <div className="brief-field" data-filled={form.name.trim() ? true : undefined}>
              <label className="brief-label" htmlFor={ids.name}>
                <span className="number brief-n" aria-hidden="true">01</span>
                <span className="label">{CONTACT.fields.name}</span>
              </label>
              <span className="brief-write" data-guard={guard || undefined}>
                <input ref={nameRef} id={ids.name} className="brief-input" autoComplete="name" value={form.name} onChange={update("name")} />
              </span>
            </div>
            <div className="brief-field" data-filled={form.company.trim() ? true : undefined}>
              <label className="brief-label" htmlFor={ids.company}>
                <span className="number brief-n" aria-hidden="true">02</span>
                <span className="label">{CONTACT.fields.company}</span>
              </label>
              <span className="brief-write">
                <input
                  id={ids.company}
                  className="brief-input"
                  autoComplete="organization"
                  value={form.company}
                  onChange={update("company")}
                />
              </span>
            </div>
          </div>

          <fieldset className="brief-field brief-ticks" data-filled={form.interest.length ? true : undefined}>
            <legend className="brief-label">
              <span className="number brief-n" aria-hidden="true">03</span>
              <span className="label">{CONTACT.fields.interest}</span>
            </legend>
            <div className="tick-grid">
              {CONTACT.interests.map((option, i) => (
                <label key={option} className="tick">
                  <input type="checkbox" name="interest" value={option} checked={form.interest.includes(option)} onChange={toggle(option)} />
                  {/* A printed box; checking it draws an ink tick that runs a little past its corner, like a pen */}
                  <span className="tick-box" aria-hidden="true">
                    <svg viewBox="0 0 26 26">
                      <path d="M7 14.5 10.8 18.5 21 4.5" pathLength="1" />
                    </svg>
                  </span>
                  <ObjectIcon name={INTEREST_ICONS[i]} className="tick-object" />
                  <span className="small">{option}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="brief-field" data-filled={form.message.trim() ? true : undefined}>
            <div className="brief-label-row">
              <label htmlFor={ids.message} className="brief-label">
                <span className="number brief-n" aria-hidden="true">04</span>
                <span className="label">{CONTACT.fields.message}</span>
              </label>
              {fromCalc && (
                <span className="label from-calc" data-seen={seen || undefined}>
                  {CONTACT.fromCalculator}
                </span>
              )}
            </div>
            {/* When the calculator fills the message, one red line traces once around the writing lines (CSS,
                4 beats) once they are in view; keyed by the hand-over, so each one traces again */}
            <div ref={linesRef} key={draft?.at ?? 0} className="brief-write brief-lines" data-traced={seen || undefined}>
              <textarea
                ref={messageRef}
                id={ids.message}
                className="brief-input brief-message"
                rows={5}
                placeholder={CONTACT.placeholder}
                value={form.message}
                onChange={update("message")}
              />
              <span className="print-only print-rules" aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
                <span />
              </span>
              <svg className="trace" aria-hidden="true">
                <rect x="0.5" y="0.5" width="100%" height="100%" pathLength="100" />
              </svg>
            </div>
          </div>

          <div className="brief-send">
            <ButtonLink href={links.app} onClick={send("app")}>
              {CONTACT.send.app}
            </ButtonLink>
            <p className="small brief-or">
              {CONTACT.send.or}{" "}
              <a className="brief-alt" href={links.gmail} target="_blank" rel="noopener noreferrer" aria-label={CONTACT.sendNames.gmail} onClick={send("gmail")}>
                <span>{CONTACT.send.gmail}</span>
              </a>
              <span className="brief-dot" aria-hidden="true">·</span>
              <a className="brief-alt" href={links.outlook} target="_blank" rel="noopener noreferrer" aria-label={CONTACT.sendNames.outlook} onClick={send("outlook")}>
                <span>{CONTACT.send.outlook}</span>
              </a>
            </p>
          </div>
          {/* On paper the buttons are gone: the address to send the filled brief to */}
          <p className="print-only brief-print-to">
            <span className="label">{CONTACT.emailLabel}</span> {EMAIL}
          </p>
          <p className="small contact-note" role="status" data-sent={sent ? "true" : "false"}>
            {/* keyed by what it says, so each new note fades in */}
            <span key={sent ?? "note"} className="contact-note-text">
              {sent ? CONTACT.sent[sent] : CONTACT.note}
            </span>
          </p>
        </form>
      </div>
    </Section>
  );
}
