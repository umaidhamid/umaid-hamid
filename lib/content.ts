// Everything the site says lives here. Edit this file and redeploy to change any text on the site.

export const PROFILE = {
  name: "Umaid Hamid",
  firstName: "Umaid",
  role: "full-stack", // reads "a full-stack developer"
  oneLiner: "I build clean, scalable, production-ready web apps: CRMs, dashboards and websites that hold up under real users and real data.",
  location: "Srinagar, Kashmir",
  company: "Oasis Ascend",
  links: {
    email: "umaidhamid48@gmail.com",
    phone: "+91 78897 72341",
    github: "https://github.com/umaidhamid",
    linkedin: "https://www.linkedin.com/in/umaid-hamid72/",
    instagram: "https://www.instagram.com/umaid_hamid",
    chess: "umaid_hamid", // Chess.com username: live ratings on the chess card, and visitors can challenge you
  },
};

// About-me diary: one page per moment in his life.
export const ABOUT = [
  { year: "2005", title: "Hello, world", text: "Born in May 2005. Today I live and work in Srinagar, Kashmir, and it's where all of this gets built." },
  { year: "2019", title: "Finished school", text: "Completed my 10th at IPHS, my first big milestone." },
  { year: "2021", title: "Higher secondary", text: "Completed my 12th at Candid Higher Secondary School, Nowgam, Srinagar, and went on to study computer applications." },
  {
    year: "2021 – 25",
    title: "BCA at NIELIT",
    text: "Studied for my Bachelor of Computer Applications at NIELIT Srinagar, under the University of Kashmir. HTML, CSS and JavaScript first, then React, Node and MongoDB, and my own full MERN projects. Graduated in 2025.",
  },
  {
    year: "2025",
    title: "Joined Oasis Ascend",
    text: "Started as a full-stack developer at Oasis Ascend in Hyderpora, Srinagar: CRMs, dashboards and client websites, built end to end with role-based access, secure APIs and clean, maintainable code.",
  },
  {
    year: "Now",
    title: "What's next",
    text: "Going deeper into backend architecture, system design and scale, learning React Native for mobile, and building rooms like this one in my spare time.",
  },
];

// One diary per project, in shelf order (up to 7 fit). `features` are short lines (about 44 characters fit on one line
// of the diary), `team` is optional, `color` tints the page when there's no `image` (a screenshot in /public).
export const PROJECTS = [
  {
    name: "Konvoy",
    year: "2026",
    role: "Full-stack developer",
    client: "Developers and teams (my own SaaS)",
    text: "A workspace for the config files git leaves out, like .env files, Docker configs and CI files. They're stored encrypted with version history, shared with teammates file by file, and synced from the web or the terminal.",
    features: [
      "Every file encrypted with AES-256-GCM",
      "Version history, diffs and one-click restore",
      "Team sharing, down to single files",
      "One-time secret links that self-destruct",
      "Env drift check and AWS Parameter Store push",
      "A CLI on npm: konvoy push, pull and share",
    ],
    highlight: "Your .env files, encrypted and in sync",
    tags: ["Next.js", "Express", "MongoDB", "TypeScript", "Node.js CLI"],
    live: "", // no live link, on purpose: the diary shows only the code link
    code: "https://github.com/umaidhamid/Konvoy",
    color: "#16324f",
    image: "",
  },
  {
    name: "Oasis Ascend CRM",
    year: "2025",
    role: "Full-stack developer",
    client: "Oasis Ascend (in-house)",
    text: "The content-operations platform Oasis Ascend runs on. Sales, Finance, Creative and Management share one workspace, so every client job is tracked from the first ticket to the final payment.",
    features: [
      "Tickets, content calendars, shoot schedules",
      "Role-based access for every department",
      "Client payments and expenses, reconciled",
      "Real-time notifications across the team",
    ],
    highlight: "One workspace for every team in the agency",
    tags: ["Next.js", "Node.js", "MongoDB", "Tailwind CSS"],
    live: "https://crm.oasisascend.com/login",
    code: "",
    color: "#3b2f7a",
    image: "/projects/oasis-crm.webp",
  },
  {
    name: "SNTPL CRM",
    year: "2025",
    role: "Backend developer",
    client: "Srinagar Net Tech Pvt. Ltd.",
    team: "2 developers · 3 months",
    text: "The CRM behind Srinagar Net Tech, an internet provider across Jammu & Kashmir. Staff attendance, field work and customer complaints run through one dashboard, and engineers in the field use its Android app.",
    features: [
      "Attendance with reports and trends",
      "Field work and customer complaints, tracked",
      "An Android app for field engineers",
      "Roles for admins, managers and staff",
      "Secure REST APIs with JWT authentication",
    ],
    highlight: "One system for the office team and the field team",
    tags: ["Next.js", "Node.js", "Express", "MongoDB", "JWT"],
    live: "https://work.sntisp.com/login",
    code: "",
    color: "#1f4f8a",
    image: "/projects/sntpl-crm.webp",
  },
  {
    name: "GoFixy",
    year: "2026",
    role: "Full-stack developer",
    client: "GoFixy Limited, London",
    text: "The website and booking system of GoFixy, a home appliance repair company in London. Customers check their postcode, choose a repair or an installation and book an engineer online in about a minute.",
    features: [
      "Postcode check right on the home page",
      "3-step booking: service, details, schedule",
      "8 appliance types, with prices shown upfront",
      "How it works, FAQs and a 90-day guarantee",
      "A staff login for the team behind it",
    ],
    highlight: "Book a repair online in about 60 seconds",
    tags: ["Next.js", "Tailwind CSS", "Online booking"],
    live: "https://gofixy.co.uk/",
    code: "",
    color: "#0f3a2e",
    image: "/projects/gofixy.webp",
  },
  {
    name: "Fertigyn Clinic",
    year: "2025",
    role: "Full-stack developer",
    client: "Fertigyn Clinic, Srinagar",
    text: "The website of Fertigyn, a fertility and IVF clinic in Srinagar. Couples can explore every treatment, meet the doctors, read real stories and book a free consultation, and the clinic keeps it all up to date itself.",
    features: [
      "7 treatment pages, from IVF to PGT testing",
      "Doctor profiles, testimonials and a gallery",
      "A blog with tagged articles",
      "Free consultation booking and WhatsApp",
      "An admin panel for the clinic's own updates",
    ],
    highlight: "The clinic updates its own site from an admin panel",
    tags: ["Next.js", "Tailwind CSS", "Admin panel"],
    live: "https://fertigynclinic.com/",
    code: "",
    color: "#13665f",
    image: "/projects/fertigyn.webp",
  },
  {
    name: "Zehran",
    year: "2026",
    role: "Developer",
    client: "Zehran, performance marketer",
    text: "A one-page portfolio for a performance marketing strategist who scales ecommerce and SaaS brands on Google, Meta and TikTok. The results come first, the proof right after.",
    features: [
      "Counters that animate as you arrive",
      "A live-style campaign dashboard up top",
      "Services, process and three case studies",
      "Certifications, experience and education",
      "A form to book a 30-minute strategy call",
    ],
    highlight: "A clean, editorial one-pager that puts results first",
    tags: ["Next.js", "Tailwind CSS", "Animation"],
    live: "https://zehran.vercel.app/",
    code: "",
    color: "#2c4fa8",
    image: "/projects/zehran.webp",
  },
  {
    name: "This room",
    year: "2026",
    role: "Design & development",
    client: "Visitors like you",
    text: "The portfolio you're standing in: a first-person 3D story you scroll through, with a conversation that changes with your choices, things you can pick up and use, and live data from Chess.com.",
    features: [
      "Knock, step in and meet my 3D avatar",
      "A conversation that follows your choices",
      "Switches, curtains, a record player, a fire",
      "Live Chess.com ratings and a challenge link",
      "Sound made in code: knocks, waves, fire",
    ],
    highlight: "Real-time 3D in the browser that runs smoothly on a laptop",
    tags: ["Next.js", "Three.js", "React Three Fiber", "Web Audio"],
    live: "/", // you're in it
    code: "",
    color: "#8a5a2b",
    image: "/projects/this-room.webp",
  },
];

// Skills by group; level is 0..1 (shown as a bar and a label: Expert, Advanced, Comfortable, Learning).
export const SKILL_GROUPS = [
  {
    name: "Frontend",
    items: [
      { name: "React", level: 0.82 },
      { name: "Next.js", level: 0.8 },
      { name: "JavaScript", level: 0.82 },
      { name: "Tailwind CSS", level: 0.86 },
      { name: "HTML & CSS", level: 0.88 },
    ],
  },
  {
    name: "Backend",
    items: [
      { name: "Node.js", level: 0.76 },
      { name: "Express", level: 0.76 },
      { name: "MongoDB", level: 0.75 },
      { name: "REST APIs", level: 0.8 },
      { name: "Auth (JWT, roles)", level: 0.74 },
    ],
  },
  {
    name: "Tools & more",
    items: [
      { name: "Git & GitHub", level: 0.78 },
      { name: "Vercel", level: 0.75 },
      { name: "Three.js / R3F", level: 0.6 },
      { name: "React Native", level: 0.4 },
    ],
  },
];
export const SKILLS = SKILL_GROUPS.flatMap((g) => g.items.map((i) => i.name));
