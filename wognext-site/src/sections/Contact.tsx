import { useEffect, useId, useRef, useState } from "react";
import { ButtonLink } from "../components/Button";
import { Section, SectionHead } from "../components/Section";
import { CONTACT, EMAIL } from "../content";
import { useArrival } from "../useArrival";

type Props = { draft: { text: string; at: number } | null };

function compose(f: { name: string; company: string; interest: string; message: string }) {
  const who = f.company ? `${f.name || "Someone"} at ${f.company}` : f.name || "the WogNext site";
  const subject = `Enquiry from ${who}`;
  const body = [
    `Name: ${f.name}`,
    `Company: ${f.company}`,
    `Interested in: ${f.interest || "not chosen yet"}`,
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
  const ids = { name: useId(), company: useId(), interest: useId(), message: useId() };
  // "What happens next" plays as a sequence when it arrives: 01, 02, 03, joined by a drawn hairline.
  const [nextList, nextArrival] = useArrival<HTMLOListElement>(1);
  const [form, setForm] = useState({ name: "", company: "", interest: "", message: "" });
  const [sent, setSent] = useState<keyof typeof CONTACT.sent | null>(null);
  const [fromCalc, setFromCalc] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const nameRef = useRef<HTMLInputElement>(null);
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

  const update = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setSent(null);
    if (key === "message") setFromCalc(false);
  };
  const links = compose(form);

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
              <button type="button" className="label copy-link draw-line" onClick={copy}>
                {copyLabel}
              </button>
            </p>
            <span className="visually-hidden" role="status">
              {copyState === "idle" ? "" : copyLabel}
            </span>
          </div>
        </div>

        <form className="plate contact-form cap-aligned" onSubmit={(e) => e.preventDefault()}>
          <div className="contact-pair">
            <div className="field">
              <label className="label" htmlFor={ids.name}>
                {CONTACT.fields.name}
              </label>
              <input ref={nameRef} id={ids.name} className="input" autoComplete="name" value={form.name} onChange={update("name")} />
            </div>
            <div className="field">
              <label className="label" htmlFor={ids.company}>
                {CONTACT.fields.company}
              </label>
              <input
                id={ids.company}
                className="input"
                autoComplete="organization"
                value={form.company}
                onChange={update("company")}
              />
            </div>
          </div>

          <fieldset className="field choices">
            <legend className="label">{CONTACT.fields.interest}</legend>
            <div className="choice-grid">
              {CONTACT.interests.map((option) => (
                <label key={option} className="choice">
                  <input
                    type="radio"
                    name={ids.interest}
                    value={option}
                    checked={form.interest === option}
                    onChange={update("interest")}
                  />
                  <span className="choice-box" aria-hidden="true" />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <div className="field-label">
              <label className="label" htmlFor={ids.message}>
                {CONTACT.fields.message}
              </label>
              {fromCalc && <span className="label from-calc">{CONTACT.fromCalculator}</span>}
            </div>
            {/* When the calculator fills the message, one red line traces once around the box to confirm it
                (CSS, 4 beats); keyed by the hand-over, so each one traces again */}
            <div key={draft?.at ?? 0} className="message-box" data-traced={fromCalc || undefined}>
              <textarea
                id={ids.message}
                className="input"
                rows={5}
                placeholder={CONTACT.placeholder}
                value={form.message}
                onChange={update("message")}
              />
              <svg className="trace" aria-hidden="true">
                <rect x="0.5" y="0.5" width="100%" height="100%" pathLength="100" />
              </svg>
            </div>
          </div>

          <div className="contact-send">
            <ButtonLink href={links.gmail} target="_blank" rel="noopener noreferrer" onClick={() => setSent("gmail")}>
              {CONTACT.send.gmail}
            </ButtonLink>
            <ButtonLink variant="second" href={links.outlook} target="_blank" rel="noopener noreferrer" onClick={() => setSent("outlook")}>
              {CONTACT.send.outlook}
            </ButtonLink>
            <ButtonLink variant="second" href={links.app} onClick={() => setSent("app")}>
              {CONTACT.send.app}
            </ButtonLink>
          </div>
          <p className="small contact-note" role="status" data-sent={sent ? "true" : "false"}>
            {sent ? CONTACT.sent[sent] : CONTACT.note}
          </p>
        </form>
      </div>
    </Section>
  );
}
