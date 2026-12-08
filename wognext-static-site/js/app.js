const { useState } = React;
const html = htm.bind(React.createElement);

const SERVICES = [
  ["AI training", "Live, hands-on sessions your team can apply the same day.", ["Microsoft Copilot for Word, Excel, PowerPoint, Outlook and Teams", "ChatGPT, Claude and Gemini for daily work", "Prompt writing that gets reliable results", "Role-based tracks for managers, HR, finance, sales and ops"]],
  ["AI consulting", "Clear, honest advice on where AI is worth your money.", ["AI readiness and opportunity assessment", "Use-case prioritisation by cost and impact", "Tool selection and licence review", "Policy, privacy and responsible-use guidelines"]],
  ["AI transformation", "A full programme from first pilot to company-wide adoption.", ["Workflow redesign and automation", "Pilot teams and internal AI champions", "Adoption tracking and success measures", "Ongoing support after launch"]],
];
const HOT = ["Microsoft 365 Copilot", "Copilot in Excel", "Copilot in Teams"];
const TOPICS = ["ChatGPT", "Claude", "Gemini", "Prompt engineering", "AI for data analysis", "Meeting and email automation", "Power Automate basics", "AI for HR and recruiting", "AI for sales and marketing", "AI for supply chain and operations", "AI for leaders", "Responsible AI and data safety"];
const STEPS = [
  ["Discover", "We map your teams, tools and slowest processes in a short assessment."],
  ["Prioritise", "You get a ranked list of AI opportunities with expected time and cost savings."],
  ["Train and build", "Workshops, pilots and automations roll out to the teams that benefit most."],
  ["Sustain", "We track adoption, coach champions and keep improving results."],
];
const WHO = [
  ["Leadership teams", "Understand what AI can and cannot do, and set a realistic strategy."],
  ["Business functions", "HR, finance, sales, operations and support learn AI workflows for their own tasks."],
  ["IT and digital teams", "Plan rollout, governance and licence use for Copilot and other tools."],
  ["Whole organisations", "Company-wide upskilling with champions in every department."],
];
const FAQ = [
  ["Do you only train on Copilot?", "No. Copilot is a core track, and we also train on ChatGPT, Claude, Gemini and automation tools, depending on what your company uses."],
  ["Can sessions be customised for our team?", "Yes. We use your own documents, reports and workflows as examples, so people practise on real work."],
  ["Do you work with non-technical staff?", "Yes. Most of our learners are business users with no coding background."],
  ["Can you help after the training ends?", "Yes. We offer follow-up coaching, champion programmes and adoption tracking."],
];
const EMAIL = "enquiries@wognext.com";

function Section({ id, title, lead, children }) {
  return html`<section id=${id}><div className="wrap">
    <h2>${title}</h2>
    ${lead && html`<p className="lead">${lead}</p>`}
    ${children}
  </div></section>`;
}

function Header() {
  return html`<header>
    <a className="logo" href="#top">Wog<span className="bl">Next</span></a>
    <nav>
      <a href="#services">Services</a><a href="#training">Training</a><a href="#process">How it works</a>
      <a href="#contact" className="btn" style=${{ marginLeft: 22, padding: "10px 20px", color: "var(--accent-ink)" }}>Book a call</a>
    </nav>
  </header>`;
}

function Hero() {
  const [k, setK] = useState(0);
  const rows = [["Reports, emails and meeting notes", "Hours saved"], ["Repetitive manual workflows", "Automated"], ["Tool licences nobody uses", "Adopted"], ["Teams unsure where to start", "Confident"]];
  return html`<main id="top"><div className="hero">
    <svg key=${k} className="rocket" viewBox="0 0 48 48" role="img" aria-label="Rocket, click to launch again" onClick=${() => setK(k + 1)}>
      <path d="M24 2c7 6 10 15 10 24l-5 6H19l-5-6C14 17 17 8 24 2z" fill="#fff"/>
      <circle cx="24" cy="17" r="4" fill="#3F67B5"/>
      <path d="M14 26l-7 9 8-1zM34 26l7 9-8-1z" fill="#B23A48"/>
      <path d="M20 34h8l-4 12z" fill="#D08A5B"/>
    </svg>
    <div>
      <h1>Your team has the AI tools. Let’s make them pay off.</h1>
      <p>Hands-on training, practical consulting and end-to-end AI transformation for companies that want faster work, lower costs and teams who actually use Copilot and other AI tools every day.</p>
      <a className="btn" href="#contact">Plan your AI programme</a><a className="btn alt" href="#services">See services</a>
      
    </div>
    <aside className="panel" aria-label="Example outcomes">
      <h3>Where companies usually gain first</h3>
      ${rows.map(([a, b]) => html`<div className="row" key=${a}><span>${a}</span><b>${b}</b></div>`)}
    </aside>
  </div></main>`;
}

function Services() {
  return html`<${Section} id="services" title="Three ways we work together" lead="Start with a workshop, or bring us in to redesign how a whole department works. Every engagement is built around your people and your processes, not a generic slide deck.">
    <div className="services">
      ${SERVICES.map(([t, d, items]) => html`<article className="svc" key=${t}>
        <h3>${t}</h3><p>${d}</p>
        <ul>${items.map((i) => html`<li key=${i}>${i}</li>`)}</ul>
      </article>`)}
    </div>
  <//>`;
}

function Training() {
  return html`<${Section} id="training" title="What we train your team on" lead="Sessions run online or on site, from half-day workshops to multi-week programmes. Content is tailored to the tools your company already pays for.">
    <div className="topics">
      ${HOT.map((t) => html`<span className="hot" key=${t}>${t}</span>`)}
      ${TOPICS.map((t) => html`<span key=${t}>${t}</span>`)}
    </div>
  <//>`;
}

function Process() {
  return html`<${Section} id="process" title="How an engagement runs" lead="A simple path that shows value early and keeps it going.">
    <ol className="steps">${STEPS.map(([t, d]) => html`<li key=${t}><h3>${t}</h3><p>${d}</p></li>`)}</ol>
  <//>`;
}

function Who() {
  return html`<${Section} id="who" title="Built for teams like yours" lead="Programmes delivered for multiple clients across different industries and team sizes.">
    <div className="who">${WHO.map(([t, d]) => html`<div key=${t}><h3>${t}</h3><p>${d}</p></div>`)}</div>
  <//>`;
}

function Calculator() {
  const [people, setPeople] = useState(25);
  const [hours, setHours] = useState(3);
  const [cost, setCost] = useState(600);
  const total = people * hours * 46;
  const fmt = (n) => Math.round(n).toLocaleString("en-IN");
  const slider = (label, value, set, min, max, step) => html`<label>${label}: <output>${value}</output>
    <input type="range" min=${min} max=${max} step=${step} value=${value} onChange=${(e) => set(+e.target.value)} onInput=${(e) => set(+e.target.value)} /></label>`;
  return html`<${Section} id="calc" title="Estimate what AI could save your team" lead="Move the sliders to get a rough yearly figure. A real assessment replaces these guesses with your own data.">
    <div className="calc">
      <div style=${{ display: "grid", gap: 18 }}>
        ${slider("People who will use AI", people, setPeople, 5, 500, 5)}
        ${slider("Hours saved per person each week", hours, setHours, 1, 10, 0.5)}
        ${slider("Average cost per working hour (₹)", cost, setCost, 200, 3000, 50)}
      </div>
      <div className="res" aria-live="polite">
        <small>Working hours freed each year</small><big>${fmt(total)}</big>
        <small>Estimated value each year</small><big>₹${fmt(total * cost)}</big>
        <small>Based on 46 working weeks. Estimate only.</small>
      </div>
    </div>
  <//>`;
}

function Faq() {
  return html`<${Section} id="faq" title="Common questions">
    ${FAQ.map(([q, a]) => html`<details key=${q}><summary>${q}</summary><p>${a}</p></details>`)}
  <//>`;
}

function Contact() {
  const [f, setF] = useState({ n: "", c: "", s: "AI training", m: "" });
  const [sent, setSent] = useState(false);
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = (e) => {
    e.preventDefault();
    const body = `Name: ${f.n}\nCompany: ${f.c}\nInterested in: ${f.s}\n\n${f.m}`;
    setSent(true);
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Enquiry from " + f.n)}&body=${encodeURIComponent(body)}`;
  };
  return html`<${Section} id="contact" title="Tell us what your team needs" lead="Share a few details and we’ll reply with a suggested plan. Pressing the button opens your email app with the message ready to send.">
    <form onSubmit=${submit}>
      <label>Your name<input required autoComplete="name" value=${f.n} onChange=${on("n")} /></label>
      <label>Company<input autoComplete="organization" value=${f.c} onChange=${on("c")} /></label>
      <label>I’m interested in
        <select value=${f.s} onChange=${on("s")}>
          ${["AI training", "AI consulting", "AI transformation programme", "Not sure yet"].map((o) => html`<option key=${o}>${o}</option>`)}
        </select>
      </label>
      <label>What would you like to improve?<textarea value=${f.m} onChange=${on("m")}></textarea></label>
      <button className="btn" type="submit">Send enquiry</button>
      ${sent && html`<p role="status" style=${{ margin: 0, color: "var(--muted)" }}>Your email app should open now. If not, write to ${EMAIL}.</p>`}
    </form>
  <//>`;
}

function App() {
  return html`<${React.Fragment}>
    <div className="wrap"><${Header} /><${Hero} /></div>
    <${Services} /><${Training} /><${Process} /><${Who} /><${Calculator} /><${Faq} /><${Contact} />
    <div className="wrap"><footer><span>© 2026 WogNext.</span><span>${EMAIL}</span></footer></div>
  <//>`;
}

ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
