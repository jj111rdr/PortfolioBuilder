// ============================================================
//  PROJECTS — featured first. `featured: true` gets a bigger card.
//  Add a `link` (live/repo URL) to show a link button; leave null to hide it.
// ============================================================

export const projects = [
  {
    name: "Portfolio Builder",
    featured: true,
    description:
      "This very site — a full-stack web app that showcases my portfolio and lets anyone upload a CV, have AI agent generate a portfolio from it, and also edit it. With backend developed in ASP .NET Core, front-end in React and self-hosted on an Oracle Cloud Linux server.",
    tech: ["ASP.NET Core", "C#", "EF Core", "SQLite", "React", "JWT Auth", "AI / LLM", "Oracle Cloud", "Linux"],
    link: null, // TODO: add repo/live link when ready
  },
  {
    name: "Real-Time Cough Detection System",
    featured: true,
    description:
      "Final-year project built during COVID-19: users cough into a microphone and the app reports whether they appear ill or healthy, prompting them to seek medical help. A web GUI (HTML/CSS/Bootstrap/JS) over a Django backend, integrated with an ANN model (Keras) trained on 5000+ samples from online sources and volunteers.",
    tech: ["Python", "Django", "Keras", "ANN", "Bootstrap", "JavaScript"],
    link: null,
  },
  {
    // TODO: CONFIRM/EDIT the description, tech, and dates — drafted from the
    // project name and your role; replace with the real details.
    name: "Road-Cleaning Verification System (Suthra Punjab)",
    featured: true,
    description:
      " A small-team R&D IoT project for the Suthra Punjab initiative that verifies roads have actually been cleaned. As Software & Electrical Lead, I led both the embedded hardware and the software — using on-vehicle IoT sensors and GPS to capture and report cleaning activity, giving authorities verifiable proof of coverage.",
    tech: ["IoT", "Embedded", "GPS", "HTML", "CSS", "JavaScript"], // TODO: confirm the real stack
    link: null,
  },
  {
    name: "Dummy Games Hosting Website",
    featured: false,
    description:
      "A semester project hosting various online games for members, backed by a database. Frontend in HTML/CSS/Bootstrap, backend in Django with a MySQL database.",
    tech: ["Django", "MySQL", "Bootstrap", "HTML", "CSS"],
    link: null,
  },
  {
    name: "Postal Management Company",
    featured: false,
    description:
      "A semester project helping a postal company manage employees and compute shortest delivery routes to cut operational costs. Used a hash table for employee records and Dijkstra's algorithm for shortest paths.",
    tech: ["C", "Data Structures", "Dijkstra", "Hash Tables"],
    link: null,
  },
  {
    name: "Bi-Directional Visitors Counter",
    featured: false,
    description:
      "A semester project counting people entering and exiting a building using a TIVA microcontroller, IR sensors for detection, and Assembly Language for the control logic.",
    tech: ["Assembly", "TIVA MCU", "Embedded", "IR Sensors"],
    link: null,
  },
];
