// ============================================================
//  WORK EXPERIENCE — newest first.
//  Each entry: role, company, location, period, and bullet points.
// ============================================================

export const experience = [
  {
    role: "Senior Software Engineer",
    company: "Powersoft19",
    location: "Lahore, Pakistan",
    period: "Aug 2023 — Present",
    highlights: [
      "Developed and maintained backend components for a power-grid monitoring web platform in ASP.NET Core with MS SQL Server and Entity Framework.",
      "Designed and built secure RESTful APIs (full CRUD over HTTPS) with JWT authentication and Swagger/OpenAPI documentation.",
      "Integrated the ASP.NET Core backend with a Python/Django Data Analysis Engine (DAE) on a separate server, using shared SQL Server job-tracking tables and file storage as the contract between the two systems.",
      "Built paginated, filterable REST APIs for DAE job history, status KPI summaries, and on-demand ZIP download of parsing/analysis logs — with per-customer data scoping and permission-based endpoint access.",
      "Architected and built a Windows desktop product for power-grid device monitoring using WinForms with an N-layered architecture and SQLite.",
      "Implemented device firmware-level communication over raw Ethernet (Pcap) — streaming captured device parameters to the UI in real time.",
      "Packaged the desktop app into Windows installers (NSIS) and integrated both products into a Jenkins CI/CD pipeline with automated notifications.",
      "Generated professional PDF test reports (iTextSharp) and MES-format exports across both products.",
      "Leveraged Claude Code (agentic AI) in daily development — feature work, bug diagnosis, and optimization — while reviewing and validating all AI-generated changes.",
      "Collaborated directly with clients and contributed to technical decision-making and product planning.",
    ],
  },
  {
    role: "Software Engineer",
    company: "NETSOL Technologies",
    location: "Lahore, Pakistan",
    period: "Jun 2022 — Jul 2023",
    highlights: [
      "Developed a fintech desktop application (WPF, MVVM, service-based architecture) for managing lenders, borrowers, commission/repossession agents, and leasing terms.",
      "Implemented backend functionality for a web-based Point-of-Sale (POS) product using ASP.NET — sales, inventory, and billing workflows.",
      "Built RESTful APIs over HTTPS for the POS web product.",
      "Designed and maintained the data layer for both applications using MS SQL Server and Entity Framework.",
      "Mentored and onboarded new team members; completed training in .NET, AngularJS, and Entity Framework.",
    ],
  },
  {
    role: "NLP Intern",
    company: "KICS, UET Lahore",
    location: "Lahore, Pakistan",
    period: "Aug 2021 — Sep 2021",
    highlights: [
      "Worked on image-to-text conversion for the Urdu language.",
      "Explored and applied various OCR engines to extract text from images.",
    ],
  },
];
