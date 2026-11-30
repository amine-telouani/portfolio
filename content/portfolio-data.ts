// Single source of truth for portfolio content, used by the 2D page and the 3D room panels.
// Edit text here only; both views read from this file.

export type Project = {
  title: string;
  meta: string;
  description: string;
  details: string[];
  tags: string[];
  metric?: { before: string; after: string; label: string };
  links: { label: string; href: string }[];
  /** Playable in the page (Maze Mayhem runs its real ROM in an in-page emulator). */
  play?: boolean;
};

export const projects: Project[] = [
  {
    title: "Synthetic Image Detector",
    meta: "Computer vision / deployed web app",
    description:
      "A dual-branch classifier that reads both the RGB image and its FFT frequency map before making a prediction.",
    details: [
      "Generated images show lower mid-frequency energy and higher high-frequency energy than real photos.",
      "Grad-CAM shows the model often focuses on background artifacts rather than the main subject."
    ],
    tags: ["Python", "CNN", "FFT", "Grad-CAM", "Computer Vision"],
    metric: { before: "94.42%", after: "95.11%", label: "accuracy, CNN baseline to dual-branch" },
    links: [
      { label: "Live demo", href: "https://deepfake-detector-c4cdq8sjhqywu5y8zgjgak.streamlit.app/" },
      { label: "Code", href: "https://github.com/amine-telouani/deepfake-detector" }
    ]
  },
  {
    title: "Scopus Bibliometric AI Agent",
    meta: "Innovpal internship / summer 2026",
    description:
      "A research profile to Excel pipeline that generates a full bibliometric report from a Scopus profile link.",
    details: [
      "Checks first-author status by author IDs, finds the SCImago quartile for the exact publication year, and exports structured statistics.",
      "FastAPI and React web app with authentication, live progress tracking, report history, and an OpenAlex fallback."
    ],
    tags: ["Python", "Scopus API", "OpenAlex", "FastAPI", "React", "Excel"],
    links: [{ label: "Repository", href: "https://github.com/amine-telouani/ai-scopus" }]
  },
  {
    // Facts from the project's README and code (C:\Users\HH\Desktop\Projet_JEE\bloodmatcher)
    title: "BloodMatcher",
    meta: "Team project / Spring Boot + React",
    description:
      "A Spring Boot app that turns a hospital's urgent blood request into a targeted alert. It notifies only donors who are compatible, eligible and nearby, and widens the search automatically if too few respond.",
    details: [
      "Matching pipeline: eligibility, donation cooldown, search radius, exact blood-type ranking, then notification of the top N donors, sent after commit through events.",
      "Registration and login with BCrypt, blood requests, donor alerts and responses, an escalation scheduler, admin endpoints with demo data, and a donor notification bell. 95 tests passing."
    ],
    tags: ["Java 21", "Spring Boot", "Spring Security", "PostgreSQL", "React", "JUnit", "Mockito"],
    links: [{ label: "Repository", href: "https://github.com/amine-telouani/bloodmatcher" }]
  },
  {
    title: "Maze Mayhem",
    meta: "NES game / 6502 Assembly",
    description:
      "A custom ROM with randomly generated mazes, shooting, enemies, multiple levels, music, sound effects, and pause states.",
    details: [
      "Built within NES hardware limits and tested in an emulator.",
      "Learned memory layout, graphics, controller input, and sound programming."
    ],
    tags: ["6502 Assembly", "NES", "Game Logic", "Sound"],
    links: [{ label: "Repository", href: "https://github.com/amine-telouani/maze-mayhem" }],
    play: true
  },
  {
    title: "Recruitment Platform",
    meta: "Team project with Youness Sbia",
    description: "A role-based recruitment platform for candidates, recruiters, and administrators.",
    details: [
      "Laravel backend with JWT authentication, secured API, job offers, and application management.",
      "React frontend with a documented API."
    ],
    tags: ["Laravel", "React", "JWT", "REST API", "PHP"],
    links: [
      {
        label: "Repository",
        href: "https://github.com/amine-telouani/projet_laravel-TELOUANI-Amine-SBIA-Youness-"
      }
    ]
  }
];

export const experience = [
  {
    date: "Summer 2026 · 1 month",
    title: "Internship at innovpal",
    detail: "AI and data engineering. See the Scopus Bibliometric AI Agent project."
  },
  {
    date: "3 days",
    title: "Orange Digital Center",
    detail:
      "AI and ML training covering search algorithms, preprocessing, feature engineering, regression, evaluation metrics, and K-means clustering."
  }
];

export const background = [
  {
    date: "Apr 2025 - Jun 2025 · 3 months",
    title: "Food Quality Control Intern",
    organization: "SOGENCOWEB · Safi, Marrakesh-Safi, Morocco",
    detail: "Quality control work focused on the food safety of fishery products.",
    points: [
      "Measured and controlled histamine levels in fishery products.",
      "Verified batch compliance with regulations and client requirements.",
      "Applied laboratory hygiene rules and HACCP principles."
    ]
  },
  {
    date: "Jul 2024 - Aug 2024 · 2 months",
    title: "Laboratory Technician Intern",
    organization: "Régie Autonome Multi-Services d'Agadir (RAMSA) · Agadir, Souss-Massa, Morocco",
    detail: "Practical laboratory work focused on monitoring drinking water quality.",
    points: [
      "Performed daily physicochemical and microbiological analyses.",
      "Checked sample compliance against quality standards.",
      "Tracked pH, chlorine, and turbidity indicators and wrote reports."
    ]
  },
  {
    date: "Jan 2025 - Jun 2025",
    title: "DFT Study of [4+2] Cycloaddition Reactions",
    organization: "Computational chemistry project",
    detail: "Kinetic and thermodynamic study of a Diels-Alder reaction using Gaussian and GaussView.",
    points: ["Analyzed global and local indices.", "Studied the reaction energy profile."]
  }
];

export const skills: [string, string[]][] = [
  ["Languages", ["Python", "JavaScript", "PHP", "6502 Assembly"]],
  ["AI / ML", ["Deep Learning", "CNNs", "Computer Vision", "Grad-CAM", "FFT analysis", "Regression", "Clustering"]],
  ["Web", ["React", "FastAPI", "Laravel", "REST APIs", "JWT"]],
  ["Data", ["Scopus API", "OpenAlex", "Excel export"]]
];

export const about = {
  heading: "A practical foundation for ambitious systems.",
  lead: "I am studying Computer Engineering and Artificial Intelligence at ENSAM Casablanca.",
  body: "Before ENSAM, I studied Instrumentation Techniques and Quality Management at École Supérieure de Technologie de Safi. That mix keeps my work close to real measurements, reliable processes, and useful software.",
  basedIn: "Casablanca, Morocco"
};

export const backgroundIntro = {
  kicker: "Earlier technical background",
  heading: "Laboratory work grounded my approach to reliable systems.",
  body: "Before focusing on computer engineering and AI, I worked in quality control, water analysis, and computational chemistry."
};

export const github = {
  kicker: "GitHub profile",
  heading: "A clearer view of the work behind the portfolio.",
  body: "Explore my repositories, technical focus, selected projects, and engineering background on GitHub.",
  cta: "Visit my GitHub profile",
  href: "https://github.com/amine-telouani"
};

export const contact = {
  heading: "Let's build something useful.",
  body: "For collaboration, internships, or technical conversations, email is the fastest way to reach me.",
  email: "a.telouani@gmail.com",
  links: [
    { label: "GitHub", href: "https://github.com/amine-telouani" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/amine-telouani-b735592a1/" }
  ]
};

export const hero = {
  kicker: "Computer engineering + AI",
  title: "Amine Telouani builds systems that turn signals into decisions.",
  intro: "Engineering student at ENSAM Casablanca, working across applied AI, data engineering, and full-stack products.",
  facts: [
    ["Education", "ENSAM Casablanca"],
    ["Focus", "AI + Data + Full-stack"],
    ["Result", "94.42% → 95.11% detector accuracy"]
  ] as [string, string][]
};
