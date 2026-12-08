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
  caption: { n: 1, name: "Robot hand, X-ray" },
};

export const TOOLS = {
  label: "We train on",
  items: ["Microsoft 365 Copilot", "ChatGPT", "Claude", "Gemini", "Power Automate"],
};

export type Figure = "Keyboard" | "Loupe" | "Settle" | "Relay";

export const SERVICES = {
  name: "Services",
  title: "Three ways to work with us",
  lead: "Start with one workshop, or bring us in to change how a whole department works.",
  plates: [
    {
      name: "Training",
      fig: { n: 2, name: "Keyboard", figure: "Keyboard" as Figure, label: "A keyboard whose keys sink under the pointer" },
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
      fig: { n: 3, name: "Loupe", figure: "Loupe" as Figure, label: "A loupe moving over a ruled sheet" },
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
      fig: { n: 4, name: "Settle", figure: "Settle" as Figure, label: "Scattered tiles settling into a tree around a hub" },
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
  lead: "Follow an example team’s week through it. Pick a step to see what we do there and what you get.",
  doLabel: "What we do",
  getLabel: "What you get",
  note: "An example team of 25. The numbers are illustrative.",
  fig: { n: 5, name: "The work line", hint: "Pick a step, or let it run" },
  steps: [
    {
      n: "01",
      name: "Discover",
      doText:
        "We talk to each team, look at the tools they already have, and list the work they repeat every week with the hours it takes.",
      getText: "A map of your team’s week, task by task.",
      table: "map" as const,
    },
    {
      n: "02",
      name: "Prioritise",
      doText: "For each task we work out how much AI can take over, which tool fits, and how hard it is to set up.",
      getText: "A ranked list, biggest saving first.",
      table: "ranked" as const,
    },
    {
      n: "03",
      name: "Train and build",
      doText:
        "Hands-on sessions for each role, on the tasks at the top of the list, using your own documents. Where a task is the same every week, we build an automation for it.",
      getText: "People who use the tools on their real work, and automations for the repeat jobs.",
      table: null,
    },
    {
      n: "04",
      name: "Sustain",
      doText: "We track who uses the tools and how much time comes back, coach your champions, and fix what isn’t working.",
      getText: "A running count of adoption and hours returned.",
      table: null,
    },
  ],
  tables: {
    task: "Task",
    hours: "Hours a week",
    saved: "Hours saved a week",
    tool: "Tool",
    total: "Total",
  },
};

export const SAVINGS = {
  name: "Savings",
  title: "Work out what AI could save you",
  lead: "Rough numbers for now. In a call we replace them with yours.",
  hoursLabel: "Hours freed each year",
  valueLabel: "Value each year (₹)",
  basis: "Based on 46 working weeks.",
  action: "Get a plan with these numbers",
  fig: { n: 6, name: "Hour counter", hint: "Move the sliders" },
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

export const CONTACT = {
  name: "Contact",
  title: "Tell us about your team",
  lead: "Say what you want to change, and we’ll reply with a suggested plan.",
  fields: {
    name: "Your name",
    company: "Company",
    interest: "I’m interested in",
    message: "What would you like to improve?",
  },
  interests: ["AI training", "AI consulting", "AI transformation programme", "Not sure yet"],
  send: { gmail: "Send with Gmail", outlook: "Send with Outlook", app: "Use my email app" },
  note: "Each button opens a ready email. Nothing is sent until you press send there.",
  emailLabel: "Email",
  copy: "Copy address",
  copied: "Copied",
};

export const FOOTER = { copyright: "© 2026 WogNext" };
