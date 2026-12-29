// All the site's copy and data lives here. Edit this file to update the portfolio.

export const profile = {
  firstName: "Mohamed",
  lastName: "Farwes",
  name: "Mohamed Farwes",
  fullName: "Mohamed Farwes Buharitheen",
  shortName: "Farwes",
  role: "AI Engineer",
  city: "Kinniya",
  country: "Sri Lanka",
  countryCode: "LK",
  timezone: "Asia/Colombo",
  timezoneLabel: "GMT+5:30",
  coords: { lat: 8.495, lon: 81.186, label: "8.4950° N, 81.1860° E" },
  codingSince: 2024,
  openToWork: true,
  status: "Learning",
  tagline: "Building quietly",
  // Words wrapped in [ ] render in blue.
  aboutHeading: "An IT undergrad fueled by [code] & [curiosity]",
  bio: "AI engineer based in Kinniya, Sri Lanka, finishing a Higher National Diploma in Information Technology at SLIATE. I build AI-powered products: offline meeting transcription in Tamil, Sinhala and English, face-recognition photo search, a video-answering learning assistant and Gemini-powered apps, shipped on Flutter, React and Node.js. Always building, always learning, always shipping.",
  email: "buharitheen.farwes@icloud.com",
  photo: "/images/farwes.jpg",
  portrait: "/images/farwes-portrait.png",
  socials: [
    { label: "GitHub", href: "https://github.com/Farwes-Code", icon: "github" },
    { label: "LinkedIn", href: "https://linkedin.com/in/mohamed-farwes", icon: "linkedin" },
    { label: "Email", href: "mailto:buharitheen.farwes@icloud.com", icon: "mail" },
  ],
};

export const navLeft = [
  { label: "Career", href: "/about#career" },
  { label: "About", href: "/about" },
];
export const navRight = [
  { label: "Projects", href: "/projects" },
  { label: "Achievements", href: "/achievements" },
];

export type Project = {
  slug: string;
  title: string;
  short: string;
  tag: string;
  role: string;
  summary: string;
  stack: string[];
  points: string[];
  github: string;
  color: string; // accent for the card art
  icon: "pill" | "food" | "users" | "qr" | "bell" | "mic" | "camera" | "video";
};

export const projects: Project[] = [
  {
    slug: "pillq",
    title: "PillQ",
    short: "Medication manager & pharmacy radar",
    tag: "Final Year Project",
    role: "Mobile App Developer",
    summary:
      "A cross-platform Flutter app that helps people take their medicine on time, identify it in seconds and find a pharmacy nearby.",
    stack: ["Flutter", "Node.js", "MySQL", "Gemini AI", "Google Maps"],
    points: [
      "Built a cross-platform Flutter mobile app to manage medication schedules, with push notification reminders that help people stay on track.",
      "Added barcode scanning to identify medicines quickly and accurately, with less manual typing.",
      "Integrated the Google Maps API so users can find nearby pharmacies in real time.",
      "Used Google Gemini AI for smart medication assistance, with a Node.js and MySQL backend for storing and retrieving data.",
    ],
    github: "https://github.com/Farwes-Code",
    color: "#22c55e",
    icon: "pill",
  },
  {
    slug: "waste-food-management",
    title: "Waste Food Management",
    short: "Connecting surplus food with people in need",
    tag: "Semester 2",
    role: "Contributing Developer",
    summary:
      "A full-stack web platform where donors list surplus edible food and people in need can browse and claim it.",
    stack: ["PHP", "HTML", "CSS", "MySQL"],
    points: [
      "Contributed to a full-stack web platform that lets users list surplus edible food, reducing food waste in the local community.",
      "Built features that let people in need browse and claim available food listings, connecting donors with recipients.",
      "Worked with the team to design and build the MySQL storage for listings and user accounts.",
    ],
    github: "https://github.com/Farwes-Code",
    color: "#f97316",
    icon: "food",
  },
  {
    slug: "employee-management",
    title: "Employee Management",
    short: "Desktop app for employee records",
    tag: "Semester 1",
    role: "Developer",
    summary:
      "A C# desktop application for creating, updating and deleting employee records through a simple, fast interface.",
    stack: ["C#", "SQL", "Windows Forms"],
    points: [
      "Built a C# desktop application to manage employee records, with create, update and delete operations.",
      "Designed a user-friendly interface for quick data entry and efficient record management.",
    ],
    github: "https://github.com/Farwes-Code",
    color: "#6366f1",
    icon: "users",
  },
  {
    slug: "tallytag",
    title: "TallyTag",
    short: "Asset survey system with QR codes",
    tag: "Open source",
    role: "Developer",
    summary:
      "An open-source asset survey application that uses QR codes for asset identification, data collection and survey management, with offline sync and multilingual support.",
    stack: ["QR codes", "Offline sync", "Multilingual"],
    points: [
      "Identifies assets by QR code to speed up data collection in the field.",
      "Manages surveys and the data collected for each asset.",
      "Syncs data collected offline once a connection is back.",
      "Supports more than one language.",
    ],
    github: "https://github.com/Farwes-Code/tallytag_01",
    color: "#14b8a6",
    icon: "qr",
  },
  {
    slug: "hedwig",
    title: "Hedwig",
    short: "Centralized notification management",
    tag: "Notification system",
    role: "Developer",
    summary:
      "A centralized system that manages and delivers notifications through multiple channels, including email and SMS.",
    stack: ["Email", "SMS", "OTP", "Webhooks", "Queues"],
    points: [
      "Delivers notifications through multiple channels, including email and SMS.",
      "Supports OTP delivery.",
      "Uses webhooks and queues for delivery.",
      "Tracks the status of every notification.",
    ],
    github: "https://github.com/yashharie/Hedwig-Centralized-Notification-Management-System",
    color: "#eab308",
    icon: "bell",
  },
  {
    slug: "voxy",
    title: "Voxy",
    short: "Offline AI meeting transcription",
    tag: "AI",
    role: "Developer",
    summary:
      "An offline AI-powered meeting transcription app that turns spoken conversations into text in Tamil, Sinhala and English, without paid cloud APIs.",
    stack: ["Offline AI", "Tamil", "Sinhala", "English"],
    points: [
      "Converts spoken meeting conversations into text.",
      "Transcribes Tamil, Sinhala and English.",
      "Runs offline, with no paid cloud APIs.",
    ],
    github: "https://github.com/yashharie/VOXY-AI-Powered-Multilingual-Meeting-Transcription-System",
    color: "#ec4899",
    icon: "mic",
  },
  {
    slug: "event-photo-organizer",
    title: "Event Photo Organizer",
    short: "Find your event photos with face recognition",
    tag: "AI",
    role: "Developer",
    summary:
      "An AI-powered web application that identifies and organizes event photographs by person using facial recognition.",
    stack: ["Face recognition", "Web app", "ZIP"],
    points: [
      "Identifies the people in event photographs with facial recognition.",
      "Organizes the photographs by person.",
      "Lets each user find all of their photographs and download them in a single ZIP file.",
    ],
    github: "https://github.com/Farwes-Code/ai-photo-finder",
    color: "#0ea5e9",
    icon: "camera",
  },
  {
    slug: "edubot-ai",
    title: "EduBot AI",
    short: "AI video learning assistant",
    tag: "AI · Education",
    role: "Developer",
    summary:
      "An AI-powered educational assistant that answers students' questions with video explanations instead of text alone.",
    stack: ["AI", "Video answers", "Education"],
    points: [
      "Answers students' questions with video-based explanations.",
      "Makes learning more interactive than text-only responses.",
    ],
    github: "https://github.com/Farwes-Code",
    color: "#8b5cf6",
    icon: "video",
  },
];

export const education = [
  {
    period: "2024 - 2027",
    title: "Higher National Diploma in Information Technology",
    place: "SLIATE",
    text: "Currently in my final semester of the HND in IT at the Sri Lanka Institute of Advanced Technological Education, building a strong base in software development, databases and networking.",
  },
  {
    period: "Before 2024",
    title: "Diploma & Foundation in Information Technology",
    place: "E-soft Metro Campus, Trincomalee",
    text: "Completed the Foundation and the Diploma in IT, covering programming, databases, web development and core computing.",
  },
];

/** Career / experience cards, connected by the drawn line. */
export const career = [
  {
    org: "PillQ",
    initials: "PQ",
    color: "#22c55e",
    period: "2026 — Present",
    role: "Mobile App Developer",
    note: "(Final Year Project)",
  },
  {
    org: "SLIATE",
    initials: "SL",
    color: "#2b7fff",
    period: "2024 — 2027",
    role: "HND in IT",
    note: "(Student)",
  },
  {
    org: "Waste Food Management",
    initials: "WF",
    color: "#f97316",
    period: "Semester 2",
    role: "Contributing Developer",
    note: "(Team project)",
  },
  {
    org: "Employee Management",
    initials: "EM",
    color: "#6366f1",
    period: "Semester 1",
    role: "Desktop App Developer",
    note: "",
  },
];

export const skills = [
  { group: "AI", items: ["Gemini AI", "OpenAI", "Whisper", "Sherpa-ONNX", "OpenCV", "Face Recognition", "Speech-to-Text"] },
  { group: "Frontend", items: ["Next.js", "React", "Svelte", "Flutter", "Tailwind CSS", "GSAP", "HTML", "CSS"] },
  { group: "Languages", items: ["TypeScript", "JavaScript", "Python", "Rust", "Go", "Dart", "C#", "PHP", "Java"] },
  { group: "Backend", items: ["Node.js", "NestJS", "FastAPI", "Axum", "REST APIs", "WebSockets", "BullMQ"] },
  { group: "Database", items: ["PostgreSQL", "pgvector", "MySQL", "Redis", "Prisma"] },
  { group: "Desktop", items: ["Tauri", "Windows Forms"] },
  { group: "Cloud & APIs", items: ["AWS S3", "Google Maps"] },
  { group: "Tools", items: ["Docker", "Git", "VS Code", "Android Studio", "XAMPP"] },
];

export const contactChips = [
  "Timezone: Colombo (GMT+5:30)",
  "Open to internships",
  "Tell me what you're building",
  "Remote-friendly",
  "Replies within 48 hours",
  "English · Tamil · Sinhala",
];

export type Achievement = {
  title: string;
  issuer: string;
  year: string;
  detail: string;
};

export const achievementGroups: { label: string; items: Achievement[] }[] = [
  {
    label: "Education",
    items: [
      {
        title: "Higher National Diploma in IT",
        issuer: "SLIATE",
        year: "2024 – 2027",
        detail: "Final semester · in progress",
      },
    ],
  },
  {
    label: "Certifications",
    items: [
      {
        title: "Diploma in Information Technology",
        issuer: "E-soft Metro Campus, Trincomalee",
        year: "Completed",
        detail: "Programming, databases, web",
      },
      {
        title: "Foundation in Information Technology",
        issuer: "E-soft Metro Campus, Trincomalee",
        year: "Completed",
        detail: "Core IT and computing",
      },
    ],
  },
  {
    label: "Projects",
    items: [
      {
        title: "PillQ — Final Year Project",
        issuer: "SLIATE",
        year: "2026",
        detail: "Flutter · Gemini AI · Google Maps",
      },
    ],
  },
];
