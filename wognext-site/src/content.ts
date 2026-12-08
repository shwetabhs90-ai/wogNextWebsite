// Page copy from docs/DIRECTION.md v2 section 4. Apostrophes are typographic; wording is unchanged.

// Contact address (DIRECTION.md section 8).
export const EMAIL = "enquiries@wognext.com";

export const NAV = [
  { href: "#services", label: "Services" },
  { href: "#how", label: "How it works" },
  { href: "#savings", label: "Savings" },
  { href: "#faq", label: "FAQ" },
];

export const PLAN_LABEL = "Get a plan for your team";
export const PLAN_HREF = "#contact";
export const PLAN_SHORT = "Get a plan";

export const HERO = {
  label: "AI training and consulting for teams",
  title: ["Your team has the AI tools.", "Let’s make them pay off."],
  lead: "We train your people to use Copilot, ChatGPT, Claude and Gemini on the reports, emails, spreadsheets and meetings they already deal with. Sessions use your own documents, and we keep coaching after launch.",
  second: { href: "#how", label: "How it works" },
  note: "Online or on site. Half‑day workshops to multi‑week programmes.",
  promise: "pay off", // marks itself at the spark
  hours: "+{n} hours a week",
  hoursCaption: "Example: a 25-person finance and operations team",
  alt: "Michelangelo’s painted hand of Adam reaching toward an X-ray of a robot hand",
  // v3.1: a small mono line under the gap tells the story while the visitor closes it
  steps: [
    { n: "01", text: "Your team has the tools" },
    { n: "02", text: "We train them on their own work" },
  ],
  hint: { fine: "Scroll, or drag his hand", touch: "Scroll to reach" },
  bridge: "Close the gap", // the button in the gap: Enter, Space or → bridges it
};

export const TOOLS = {
  label: "We train on",
  items: ["Microsoft 365 Copilot", "ChatGPT", "Claude", "Gemini", "Power Automate"],
};


export const SERVICES = {
  name: "Services",
  title: "Three ways to work with us",
  lead: "Start with one workshop, or bring us in to change how a whole department works.",
  plates: [
    {
      name: "Training",
      fig: { n: 2, name: "Typewriter", station: "fit" as const },
      line: "Live, hands-on sessions people use the same day.",
      items: [
        "Microsoft Copilot in Word, Excel, PowerPoint, Outlook and Teams",
        "ChatGPT, Claude and Gemini for daily work",
        "Prompt writing that gets reliable results",
        "Tracks for managers, HR, finance, sales and operations",
      ],
    },
    {
      name: "Consulting",
      fig: { n: 3, name: "Balance", station: "scan" as const },
      line: "Advice on where AI is worth paying for, and where it isn’t.",
      items: [
        "AI readiness assessment",
        "Use cases ranked by cost and impact",
        "Tool and licence review",
        "Policy, privacy and responsible-use guidelines",
      ],
    },
    {
      name: "Transformation",
      fig: { n: 4, name: "Gear train", station: "output" as const },
      line: "From the first pilot team to the whole company.",
      items: [
        "Workflow redesign and automation",
        "Pilot teams and internal AI champions",
        "Adoption tracking",
        "Support after launch",
      ],
    },
  ],
  topics: {
    label: "What we train on",
    tag: "Most asked",
    asked: ["Microsoft 365 Copilot", "Copilot in Excel", "Copilot in Teams"],
    rest: [
      "ChatGPT",
      "Claude",
      "Gemini",
      "Prompt writing",
      "AI for data analysis",
      "Meeting and email automation",
      "Power Automate basics",
      "AI for HR and recruiting",
      "AI for sales and marketing",
      "AI for supply chain and operations",
      "AI for leaders",
      "Responsible AI and data safety",
    ],
  },
};

export const HOW = {
  name: "How it works",
  title: "How an engagement runs",
  lead: "Here is one example team’s week, task by task. Pick a step to see what we do and what you keep.",
  doLabel: "What we do",
  getLabel: "What you get",
  note: "Example: a 25-person finance and operations team. The numbers are illustrative; step 01 finds yours.",
  fig: { n: 5, name: "The work line", hint: "Pick a step, or let it run" },
  // EE5: FIG. 5's drive knob: its name for keyboards and screen readers ("Belt speed: 2×"), and the hint
  // for each belt speed it sets (1×, 2×, held), shown for a moment after a turn.
  belt: { label: "Belt speed", states: ["Belt 1×", "Belt 2×", "Belt held"], names: ["1×", "2×", "held"] },
  steps: [
    {
      n: "01",
      name: "Discover",
      doText:
        "We talk to each team, look at the tools they already have, and list the work they repeat every week with the hours it takes.",
      getText: "A task list for each team, with the hours each task takes.",
      table: "map" as const,
    },
    {
      n: "02",
      name: "Prioritise",
      doText: "For each task we work out how much AI can draft or automate, which tool fits, and what it takes to set up.",
      getText: "A ranked list of tasks, each with its tool and its setup.",
      table: "ranked" as const,
    },
    {
      n: "03",
      name: "Train and build",
      doText:
        "We run hands-on sessions for each role on the top tasks, using your own files. For tasks that repeat the same way every week, we build an automation and hand it over.",
      getText: "Sessions run on your own files, the prompts from them to reuse, and automations with handover notes.",
      table: null,
    },
    {
      n: "04",
      name: "Sustain",
      doText:
        "We track how many people use the tools and the hours saved, coach your internal champions, and change the sessions where use drops.",
      getText: "A regular report on use and hours saved, team by team.",
      table: null,
    },
  ],
  tables: {
    rank: "Rank",
    task: "Task",
    hours: "Hours a week",
    hoursShort: "Hrs/wk", // on phones, where the full label wraps (EDIT-1.md, section 7)
    saved: "Hours saved a week",
    savedShort: "Hrs", // on phones the ranked table has room for three letters
    tool: "Tool",
    setup: "Setup",
    total: "Total",
  },
};

export const SAVINGS = {
  name: "Savings",
  title: "Work out what AI could save you",
  lead: "Rough numbers for now. In a call we replace them with yours.",
  hoursLabel: "Hours saved each year",
  valueLabel: "Value each year (₹)",
  basis: "Based on 46 working weeks.",
  action: "Get a plan with these numbers",
  fig: { n: 6, name: "Hour counter", hint: "Move the sliders" },
  // The drawn reset knob on FIG. 6 is a real button: its name for keyboards and screen readers.
  reset: "Reset the calculator",
  // EE1: FIG. 6's hint while every slider is at its maximum.
  full: "Scale full · start with one pilot team",
};

export const FAQ = {
  name: "FAQ",
  title: "Questions",
  items: [
    {
      q: "Do you only train on Copilot?",
      a: "No. Copilot is a core track. We also train on ChatGPT, Claude, Gemini and automation tools, whichever your company uses.",
    },
    {
      q: "Can sessions be built around our team?",
      a: "They can. We use your own documents, reports and workflows as examples, so people practise on real work.",
    },
    {
      q: "Do you work with non-technical staff?",
      a: "Most of the people we train don’t write code. Sessions are built for them.",
    },
    {
      q: "Can you help after the training ends?",
      a: "We offer follow-up coaching, champion programmes and adoption tracking.",
    },
  ],
};

// "Close the gap": the one place on the page where the two fingertips touch (DIRECTION.md, Close the gap)
export const CLOSE = {
  name: "The point",
  title: "Close the gap.",
  lead: "The example team loses 50 hours a week to repeat work. Training closes it.",
  // The part of the lead that is underlined in red when the caliper closes.
  leadMark: "Training closes it.",
  // FIG. 7's corners: the hint and readout while it closes, then what the touch gives back.
  hint: "Scroll to close",
  closedHint: "Closed",
  // Once shut, the caliper replays its snap on a tap: the hint says so with a fine pointer, and this
  // is its name while it can be pressed.
  closedTap: "Closed · tap to close again",
  closedName: "Caliper, closed. Press to close it again.",
  gap: "GAP {n} h",
  back: "+{n} h back",
  // The payoff over the caliper at the touch: the number rolls up on the hero's drums.
  payoff: { number: "+{n}", unit: "hours back" },
  figure: "Adam’s engraved fingertip and the X-ray of a robot’s fingertip touch, with a small red point where they meet.",
};

export const CONTACT = {
  name: "Contact",
  title: "Tell us about your team",
  lead: "Say what you want to change, and we’ll reply with a suggested plan.",
  // Proposed copy (2026-12-08), for the art director's approval: the next steps, the placeholder,
  // the send states and the calculator tag.
  nextLabel: "What happens next",
  next: [
    { n: "01", text: "You send this from your own email, so you keep a copy." },
    { n: "02", text: "We read it and reply with a suggested plan for your team." },
    { n: "03", text: "If the plan fits, we set up a call to shape it around your people and tools." },
  ],
  // The form is printed as a brief: its top row, then the fields numbered like the steps
  brief: "Brief Nº {n} · WogNext", // {n}: this visitor's brief number, 001 on a first visit
  drafted: "Drafted", // stamped beside the date once a brief with something in it is sent
  briefName: "Your brief",
  fields: {
    name: "Your name",
    company: "Company",
    interest: "What you’re after",
    message: "What would you like to improve?",
  },
  placeholder: "For example: our finance team loses most of Monday to the weekly MIS report.",
  fromCalculator: "From the savings calculator",
  interests: ["AI training", "AI consulting", "AI transformation", "Not sure yet"],
  sendLabel: "Send with",
  // The red button opens the visitor's own mail app (the buyers live in Microsoft 365); Gmail and
  // Outlook on the web are the two text links after one "or"
  send: { app: "Send by email", gmail: "Gmail", outlook: "Outlook", or: "or use" },
  sendNames: { gmail: "Send with Gmail on the web", outlook: "Send with Outlook on the web" },
  sent: {
    gmail: "Gmail opened in a new tab with your message. Press send there.",
    outlook: "Outlook opened in a new tab with your message. Press send there.",
    app: "Your email app should open with your message. Press send there.",
  },
  note: "Each opens a ready email, in your mail app or on the web. Nothing is sent until you press send there.",
  emailLabel: "Or write to us",
  copy: "Copy address",
  copied: "Copied",
  copyByHandMac: "Press ⌘C to copy",
  copyByHand: "Press Ctrl+C to copy",
};

export const FOOTER = {
  copyright: "© 2026 WogNext",
  line: "AI training and consulting for teams",
  colophon:
    "Set in Instrument Sans and IBM Plex Mono. Adam’s hand from Michelangelo’s Creation of Adam, about 1512, public domain.",
  // On the two days the hero's sources were first shown, a line is added under the colophon (local date)
  onThisDay: {
    "12-22": "On this day in 1895, Wilhelm Röntgen made the first X-ray of a hand: Anna Bertha Röntgen’s, ring and all.",
    "11-01": "On this day in 1512, the Sistine Chapel ceiling, Adam’s hand among it, was first shown.",
  } as Record<string, string>,
  siteLabel: "On this page",
  contactLabel: "Contact",
  where: "Online or on site",
  top: "Back to top",
  links: [...NAV, { href: "#contact", label: "Contact" }],
};
