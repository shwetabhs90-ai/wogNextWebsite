import { useEffect, useId, useState } from "react";
import { Button, ButtonLink } from "../components/Button";
import { Section } from "../components/Section";
import { CONTACT, EMAIL } from "../content";

type Props = { draft: { text: string; at: number } | null };

function compose(f: { name: string; company: string; interest: string; message: string }) {
  const who = f.company ? `${f.name || "Someone"} at ${f.company}` : f.name || "the WogNext site";
  const subject = `Enquiry from ${who}`;
  const body = [
    `Name: ${f.name}`,
    `Company: ${f.company}`,
    `Interested in: ${f.interest}`,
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
  const [form, setForm] = useState({ name: "", company: "", interest: CONTACT.interests[0], message: "" });
  const [copied, setCopied] = useState(false);

  // The Savings button writes its numbers into the message; the visitor can edit them.
  useEffect(() => {
    if (draft) setForm((f) => ({ ...f, message: draft.text }));
  }, [draft]);

  const update = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));
  const links = compose(form);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Section id="contact" name={CONTACT.name} labelledBy="contact-title">
      <div className="grid contact">
        <div className="contact-head">
          <h2 id="contact-title" className="h2">
            {CONTACT.title}
          </h2>
          <p className="lead">{CONTACT.lead}</p>
        </div>

        <form className="plate contact-form" onSubmit={(e) => e.preventDefault()}>
          <div className="contact-pair">
            <div className="field">
              <label className="label" htmlFor={ids.name}>
                {CONTACT.fields.name}
              </label>
              <input id={ids.name} className="input" autoComplete="name" value={form.name} onChange={update("name")} />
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
          <div className="field">
            <label className="label" htmlFor={ids.interest}>
              {CONTACT.fields.interest}
            </label>
            <select id={ids.interest} className="input" value={form.interest} onChange={update("interest")}>
              {CONTACT.interests.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor={ids.message}>
              {CONTACT.fields.message}
            </label>
            <textarea id={ids.message} className="input" rows={5} value={form.message} onChange={update("message")} />
          </div>
          <div className="contact-send">
            <ButtonLink href={links.gmail} target="_blank" rel="noopener noreferrer">
              {CONTACT.send.gmail}
            </ButtonLink>
            <ButtonLink variant="second" href={links.outlook} target="_blank" rel="noopener noreferrer">
              {CONTACT.send.outlook}
            </ButtonLink>
            <ButtonLink variant="second" href={links.app}>
              {CONTACT.send.app}
            </ButtonLink>
          </div>
          <p className="contact-note">{CONTACT.note}</p>
        </form>

        <aside className="contact-aside" aria-label={CONTACT.emailLabel}>
          <p className="label">{CONTACT.emailLabel}</p>
          <a className="contact-email" href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
          <div>
            <Button variant="second" onClick={copy} aria-live="polite">
              {copied ? CONTACT.copied : CONTACT.copy}
            </Button>
          </div>
        </aside>
      </div>
    </Section>
  );
}
