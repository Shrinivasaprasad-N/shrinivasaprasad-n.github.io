import type { ByteExplanationEntry, ByteSettings, PronunciationEntry } from '../types';

export type ByteExpression =
  | 'happy'
  | 'angry'
  | 'curious'
  | 'surprised'
  | 'thinking'
  | 'confident'
  | 'confused'
  | 'excited'
  | 'sad'
  | 'sleepy'
  | 'attentive'
  | 'speaking';

export const DEFAULT_PRONUNCIATION_DICTIONARY: PronunciationEntry[] = [
  { term: 'Shrinivasaprasad Naduvinamani', pronunciation: 'Shrinivasaprasad Naduvinamani', ipa: '', note: 'Edit to match your exact spoken pronunciation' },
  { term: 'FanciStore', pronunciation: 'Fancy Store', ipa: '', note: 'Retail SaaS platform' },
  { term: 'DataStow', pronunciation: 'Data Stow', ipa: '', note: 'Enterprise data platform' },
  { term: 'Raitha Rakshe', pronunciation: 'Raitha Rakshe', ipa: '', note: 'Farmer mobile app' },
  { term: 'RedFlow', pronunciation: 'Red Flow', ipa: '', note: 'Blood bank management system' },
  { term: 'CropConnect', pronunciation: 'Crop Connect', ipa: '', note: 'Agricultural bidding marketplace' },
  { term: 'Turya Tech Solutions', pronunciation: 'Turya Tech Solutions', ipa: '', note: 'Internship startup' },
  { term: 'PostgreSQL', pronunciation: 'Postgres Q L', ipa: '', note: 'Relational database' },
  { term: 'MongoDB', pronunciation: 'Mongo D B', ipa: '', note: 'NoSQL database' },
  { term: 'JavaScript', pronunciation: 'Java Script', ipa: '', note: 'Web language' },
  { term: 'GitHub', pronunciation: 'Git Hub', ipa: '', note: 'Code hosting' },
  { term: 'VTU', pronunciation: 'V T U', ipa: '', note: 'Visvesvaraya Technological University' },
  { term: 'Django', pronunciation: 'Jango', ipa: '', note: 'Python web framework' },
  { term: 'Python', pronunciation: 'Python', ipa: '', note: 'Primary language' },
  { term: 'Flask', pronunciation: 'Flask', ipa: '', note: 'Python micro-framework' },
  { term: 'React', pronunciation: 'React', ipa: '', note: 'UI library' },
  { term: 'Linux', pronunciation: 'Lin-ucks', ipa: '', note: 'Operating system' },
];

export function applyPronunciation(text: string, dictionary: PronunciationEntry[]): string {
  let out = (text || '')
    .replace(/•/g, '. ')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\bfancistore\.in\b/gi, 'Fancy Store dot in')
    .replace(/\bgetdatastow\.com\b/gi, 'get data stow dot com')
    .replace(/\b50[\s-]*(?:km|kilometer|kilometers)\b/gi, 'fifty kilometers')
    .replace(/\bTCP\/IP\b/gi, 'T C P I P')
    .replace(/\bCCNA\b/g, 'C C N A')
    .replace(/\bOWASP\b/g, 'O wasp')
    .replace(/\bCTF\b/g, 'C T F')
    .replace(/\bDSA\b/g, 'D S A')
    .replace(/\bAPI\b/g, 'A P I')
    .replace(/\bSQL\b/g, 'S Q L')
    .replace(/\bPDF\b/g, 'P D F')
    .replace(/\bHTML\b/g, 'H T M L')
    .replace(/\bCSS\b/g, 'C S S')
    .replace(/\bREST\b/g, 'rest')
    .replace(/\bTCE\b/g, 'T C E');
  const sorted = [...dictionary]
    .filter((e) => e.term && e.pronunciation)
    .sort((a, b) => b.term.length - a.term.length);
  for (const entry of sorted) {
    if (entry.term.toLowerCase() === entry.pronunciation.toLowerCase()) continue;
    const escaped = entry.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), entry.pronunciation);
  }
  return out;
}

export type ByteAnimationState =
  | 'idle'
  | 'walking'
  | 'flying'
  | 'landing'
  | 'thinking'
  | 'talking'
  | 'pointing'
  | 'waving'
  | 'coding'
  | 'reading'
  | 'celebrating'
  | 'thoughtful'
  | 'sleeping';

export type ByteAccessoryKey =
  | 'none'
  | 'scarf'
  | 'headset_laptop'
  | 'shopping_bag'
  | 'data_laptop'
  | 'plant'
  | 'health_badge'
  | 'basket'
  | 'laptop'
  | 'scholar';

export type ByteSectionId =
  | 'home'
  | 'about'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'learning'
  | 'philosophy'
  | 'github'
  | 'resume'
  | 'contact';

export type ExplanationDepth = 'overview' | 'detailed' | 'technical';

export interface ByteSectionMeta {
  id: ByteSectionId;
  label: string;
  actionLabel: string;
  nextSection?: ByteSectionId;
  defaultState: ByteAnimationState;
  accessory: ByteAccessoryKey;
  facing: number;
}

export const DEFAULT_SECTION_EXPLANATIONS: Record<ByteSectionId, ByteExplanationEntry> = {
  home: {
    title: 'Home — Introduction',
    overview:
      "Welcome! I'm BYTE, your guide to Shrinivasaprasad Naduvinamani's portfolio. He is a Computer Science student, Software Developer Intern at Turya Tech Solutions, and a builder focused on practical web applications with Python, Django, Flask, and React.",
    detailed:
      'Feel free to explore at your own pace. From here, you can read about his background in Gadag, Karnataka, his startup internship, five featured software products, his core toolkit, ongoing learning tracks, GitHub repositories, resume, and contact details. Whenever you want a quick explanation, just scroll to a section and click me.',
    technical:
      'This portfolio runs on a React, TypeScript, and Tailwind CSS frontend connected to a Python Flask API with SQLite storage. It also features a protected admin dashboard for updating the profile photo, resume PDF, projects, skills, and my own settings.',
  },
  about: {
    title: 'About Me',
    overview:
      "Here you'll get to know Shrinivasaprasad beyond the code. He is pursuing his Bachelor of Engineering in Computer Science at Tontadarya College of Engineering in Gadag, under VTU, and loves turning everyday problems into dependable software.",
    detailed:
      'He enjoys working across the full stack—from designing backend logic and databases to crafting clean, responsive interfaces. Along with web development, he has a strong curiosity for what happens under the hood, exploring Linux internals, operating systems, networking, cybersecurity, and system design.',
    technical:
      'This section highlights his verified milestones: five featured projects, an active startup internship, hands-on product collaboration, and full-stack development experience—all editable directly through the admin dashboard.',
  },
  experience: {
    title: 'Experience — Turya Tech Solutions',
    overview:
      'This is where academic learning meets real product work. Shrinivasaprasad currently serves as a Software Developer Intern at Turya Tech Solutions, a startup building practical digital products.',
    detailed:
      'As part of a lean two-member development team, he works closely on real applications from implementation through debugging and testing. His main contributions include DataStow, an enterprise data management platform, and Raitha Rakshe, a farmer-focused mobile app available on the Google Play Store.',
    technical:
      'Working in a small startup team means taking broad responsibility across feature implementation, troubleshooting issues, and verifying software quality. You can select DataStow or Raitha Rakshe right on the card to jump straight into their project showcases.',
  },
  projects: {
    title: 'Featured Projects',
    overview:
      "You're looking at five distinct products spanning retail SaaS, enterprise data management, agricultural technology, and healthcare software.",
    detailed:
      'The lineup includes FanciStore for local retailers going online, DataStow for enterprise data management and analytics, Raitha Rakshe for farmers on Google Play, RedFlow for blood bank inventory tracking, and CropConnect, a separate marketplace where farmers and buyers trade through bidding and auctions.',
    technical:
      "Scroll to any project card and click me again—I'll switch context to that specific project and walk you through its purpose, workflows, verified tech stack, and Shrinivasaprasad's role.",
  },
  skills: {
    title: 'Technical Skills',
    overview:
      'This toolkit brings together the technologies Shrinivasaprasad uses to build and ship applications, centered on Python, Django, Flask, JavaScript, React, PostgreSQL, and MongoDB.',
    detailed:
      'To keep things honest and easy to scan, his skills are grouped cleanly into Programming, Backend Development, Frontend Development, Databases, Developer Tools, and AI Tools, without arbitrary percentage bars.',
    technical:
      'Notice how the page separates his practical development stack from foundational areas he is actively studying, such as Linux internals, operating systems, networking, cybersecurity, system design, and data structures and algorithms.',
  },
  learning: {
    title: 'Current Learning & Growth',
    overview:
      'Good engineers never stop studying. This section shares the core systems and security topics Shrinivasaprasad is actively exploring alongside his regular development work.',
    detailed:
      'His study plan is organized into four tracks: Systems with Linux internals and operating systems; Networking with TCP/IP, CCNA concepts, Wireshark, and Nmap; Security with Security+ fundamentals, Burp Suite, OWASP ZAP, and CTF labs; and Development with Python, Django, system design, DSA, and open-source contributions.',
    technical:
      'Everything listed here represents active, ongoing learning and hands-on lab practice rather than completed certifications or senior-level claims.',
  },
  philosophy: {
    title: 'Developer Philosophy',
    overview: 'Four words capture his approach to engineering: Dream, Build, Secure, and Impact.',
    detailed:
      'His guiding quote is simple: building my future, line by line. It reflects a steady commitment to consistency over motivation, learning something useful every day, and creating software that solves genuine, real-world problems.',
    technical:
      'That mindset connects day-to-day execution—code, debug, deploy, repeat—with long-term growth in systems architecture and security-conscious engineering.',
  },
  github: {
    title: 'GitHub Activity',
    overview:
      "Want to look directly at the code? This section connects to Shrinivasaprasad's public GitHub profile and highlights his recently updated repositories.",
    detailed:
      'Each repository card displays the project name, primary language, last updated date, and a direct link so you can inspect the source code on GitHub.',
    technical:
      'The Flask backend fetches public data from the official GitHub REST API through /api/github and caches responses in SQLite for 20 minutes to keep loads fast and stay within rate limits. No commit counts or activity metrics are fabricated.',
  },
  resume: {
    title: 'Resume & Credentials',
    overview:
      "Here is the full snapshot. You can preview Shrinivasaprasad's latest resume right on this page, open it in a new tab, or download a PDF copy.",
    detailed:
      'It brings together his Computer Science degree at TCE Gadag, his internship at Turya Tech Solutions, all five featured projects, his technical toolkit, and his college-level recognition for CropConnect.',
    technical:
      'The PDF streams directly from /api/resume/file with no-store caching, so whenever a newer resume is uploaded in the admin dashboard, both the viewer and the hero download button update immediately.',
  },
  contact: {
    title: 'Contact',
    overview:
      'Have an internship opportunity, project idea, or question? You can reach Shrinivasaprasad by email, phone, GitHub, LinkedIn, or the contact form right here.',
    detailed:
      'He is based in Gadag, Karnataka, India, and you can email him directly at prasadshrinivas7@gmail.com or send a message using the form beside this panel.',
    technical:
      'Submitted messages are validated on the server via POST /api/contact with rate limiting, stored safely in SQLite for review inside the admin dashboard, and optionally forwarded by email when SMTP is configured.',
  },
};

export const DEFAULT_PROJECT_EXPLANATIONS: Record<string, ByteExplanationEntry> = {
  fancistore: {
    title: 'FanciStore',
    overview:
      'FanciStore helps traditional local shops and boutiques move online smoothly. It is a SaaS e-commerce platform that pairs a customer shopping experience with dedicated store management tools.',
    detailed:
      'Many offline retailers want an online presence without building expensive custom software. FanciStore solves that with an integrated ecosystem: a customer shopping app called Boutique, an enterprise app for shop owners, and a connected storefront website. Shrinivasaprasad worked on building both the consumer and enterprise experiences across the ecosystem.',
    technical:
      "At the product level, FanciStore cleanly separates three surfaces: the Boutique app for product discovery and shopping, the enterprise console for store owners, and the fancistore.in web platform connecting them. Internal backend services and payment details aren't listed here since only verified scope is shared.",
  },
  datastow: {
    title: 'DataStow',
    overview:
      'DataStow is an enterprise data management and analytics platform built to help large, data-driven organizations organize, retrieve, and analyze their information efficiently.',
    detailed:
      'Co-developed by Shrinivasaprasad inside a two-member team at Turya Tech Solutions, DataStow represents hands-on startup product engineering. He contributed to feature implementation, debugging, and software testing. Notably, DataStow was selected for the final round of the Elevate Karnataka program, with results awaited as of the latest resume.',
    technical:
      'His engineering work focused on practical feature delivery, issue diagnosis, and testing across enterprise document and data workflows within a lean startup team, keeping proprietary internals private.',
  },
  'raitha-rakshe': {
    title: 'Raitha Rakshe',
    overview:
      'Raitha Rakshe is an all-in-one mobile application created to bring practical digital services to farmers. It was co-developed at Turya Tech Solutions and successfully published on the Google Play Store.',
    detailed:
      'Bringing multiple farming resources into a single mobile app makes technology easier to use in everyday agricultural work. Shrinivasaprasad collaborated closely in a two-person team across development, feature implementation, and testing through to Play Store release. Keep in mind this is a separate product from CropConnect.',
    technical:
      'The project spanned collaborative mobile application development, debugging, and release testing inside Turya Tech Solutions, culminating in a live Google Play Store listing.',
  },
  redflow: {
    title: 'RedFlow',
    overview:
      'RedFlow—whose tagline is Connecting Blood, Saving Lives—is a web platform focused on blood bank inventory management, stock synchronization, and nearby availability tracking.',
    detailed:
      'Rather than acting as a direct donor-matching site, RedFlow tracks actual blood bank stock levels and helps visitors locate nearby banks within a 50-kilometer radius. Inventory is clearly categorized as Available with 10 or more units, Limited with 1 to 9 units, or Out of Stock at 0 units. Shrinivasaprasad built the full-stack application end to end.',
    technical:
      'RedFlow runs on Python, Django, PostgreSQL, HTML, CSS, and JavaScript. Relational inventory records synchronize with stock updates, apply clear availability thresholds, and power location-based discovery across a 50-kilometer geographical radius.',
  },
  cropconnect: {
    title: 'CropConnect',
    overview:
      'CropConnect is a digital agricultural marketplace that connects farmers directly with buyers through product listings, bidding, and online auctions.',
    detailed:
      'It provides dedicated workflows for both farmers and buyers, making it simpler to list produce and run transparent price bidding. Shrinivasaprasad developed CropConnect as an independent academic project—distinct from Raitha Rakshe—and earned a college-level certification for his work.',
    technical:
      'Built with Python, Flask, MongoDB, HTML, CSS, and JavaScript, CropConnect uses document-based storage in MongoDB to manage role-specific farmer and buyer workflows, produce listings, bids, and auction states.',
  },
};

export const DEFAULT_BYTE_SETTINGS: ByteSettings = {
  enabled: true,
  autoIntro: false,
  interactiveMode: true,
  speechBubbles: false,
  sectionAnimations: true,
  movementMode: 'flight',
  cursorAwareness: true,
  idleFrequency: 1.0,
  enableFlying: true,
  enableIdle: true,
  enableProjectAnimations: true,
  enableInteractionAnimations: true,
  enableMobileAnimations: true,
  introMode: 'click',
  introDelayMs: 700,
  speechDurationMs: 6000,
  messageCooldownMs: 2500,
  characterScale: 1.0,
  voice: { enabled: true, rate: 0.96, volume: 0.9, preferredVoice: '' },
  pronunciationDictionary: DEFAULT_PRONUNCIATION_DICTIONARY,
  animations: {
    idle: true,
    walking: true,
    flying: true,
    landing: true,
    thinking: true,
    talking: true,
    pointing: true,
    waving: true,
    coding: true,
    reading: true,
    celebrating: true,
    thoughtful: true,
    sleeping: true,
  },
  accessories: {
    fancistore: true,
    datastow: true,
    'raitha-rakshe': true,
    redflow: true,
    cropconnect: true,
  },
  explanations: {
    sections: DEFAULT_SECTION_EXPLANATIONS,
    projects: DEFAULT_PROJECT_EXPLANATIONS,
  },
  messages: {
    heroPrimary: "Hey there! I'm BYTE.",
    heroSecondary: 'Click me anytime to explore projects, experience, and skills!',
    aboutPrimary: 'Meet the developer behind these projects!',
    aboutSecondary: 'Someone who loves building things and understanding how technology works.',
    aboutExtra:
      "He's passionate about software development, backend engineering, Linux internals, networking, and building real-world applications.",
    experiencePrimary: "He's building real-world products at Turya Tech Solutions!",
    experienceSecondary:
      'Working as part of a two-member development team, contributing to product development, implementation, debugging, and testing.',
    skillsPrimary: "Here's his developer toolkit!",
    skillsSecondary: 'Python, Django, Flask, JavaScript, React, PostgreSQL, MongoDB, and more.',
    learningPrimary: 'Always learning. Always building.',
    learningSecondary:
      'Currently exploring Linux internals, operating systems, networking, cybersecurity, and system design.',
    philosophyPrimary: 'Code. Debug. Deploy. Repeat!',
    philosophySecondary: 'Building the future, line by line.',
    githubPrimary: 'Curious about the code? Check out his public GitHub repositories!',
    resumePrimary: 'Need the full snapshot? Preview or download his latest resume PDF here!',
    contactPrimary: "That's Shrinivasaprasad's world!",
    contactSecondary: "Have an interesting idea? Let's build something together.",
    contactSuccess: 'Awesome! Your message has been sent!',
    projects: {
      fancistore: {
        primary: "Let's take local businesses online!",
        secondary:
          'FanciStore helps traditional retailers, shops, and boutiques establish their online presence.',
      },
      datastow: {
        primary: 'Working with data, building smarter solutions!',
        secondary: 'DataStow focuses on enterprise data management and analytics.',
      },
      'raitha-rakshe': {
        primary: 'Technology can make a real difference!',
        secondary: 'Raitha Rakshe is an all-in-one digital platform developed for farmers.',
      },
      redflow: {
        primary: 'Building technology with meaningful impact.',
        secondary:
          'RedFlow helps manage blood inventory and provides blood availability information.',
      },
      cropconnect: {
        primary: 'Connecting farmers with buyers!',
        secondary:
          'CropConnect creates a digital marketplace with product bidding and auction functionality.',
      },
    },
  },
};

export const BYTE_SECTION_ORDER: ByteSectionId[] = [
  'home',
  'about',
  'experience',
  'projects',
  'skills',
  'learning',
  'philosophy',
  'github',
  'resume',
  'contact',
];

export const BYTE_SECTIONS: Record<ByteSectionId, ByteSectionMeta> = {
  home: {
    id: 'home',
    label: 'Home',
    actionLabel: 'Explain Portfolio',
    nextSection: 'about',
    defaultState: 'idle',
    accessory: 'scarf',
    facing: -0.25,
  },
  about: {
    id: 'about',
    label: 'About Me',
    actionLabel: 'Explain About Me',
    nextSection: 'experience',
    defaultState: 'idle',
    accessory: 'scarf',
    facing: -0.22,
  },
  experience: {
    id: 'experience',
    label: 'Experience',
    actionLabel: 'Explain My Experience',
    nextSection: 'projects',
    defaultState: 'coding',
    accessory: 'headset_laptop',
    facing: -0.28,
  },
  projects: {
    id: 'projects',
    label: 'Projects',
    actionLabel: 'Explain Projects',
    nextSection: 'skills',
    defaultState: 'idle',
    accessory: 'scarf',
    facing: -0.26,
  },
  skills: {
    id: 'skills',
    label: 'Skills',
    actionLabel: 'Explain My Skills',
    nextSection: 'learning',
    defaultState: 'coding',
    accessory: 'laptop',
    facing: -0.26,
  },
  learning: {
    id: 'learning',
    label: 'Learning',
    actionLabel: 'Explain Learning Tracks',
    nextSection: 'philosophy',
    defaultState: 'reading',
    accessory: 'scholar',
    facing: -0.22,
  },
  philosophy: {
    id: 'philosophy',
    label: 'Philosophy',
    actionLabel: 'Explain Philosophy',
    nextSection: 'github',
    defaultState: 'idle',
    accessory: 'scarf',
    facing: -0.2,
  },
  github: {
    id: 'github',
    label: 'GitHub',
    actionLabel: 'Explain GitHub Section',
    nextSection: 'resume',
    defaultState: 'coding',
    accessory: 'laptop',
    facing: -0.25,
  },
  resume: {
    id: 'resume',
    label: 'Resume',
    actionLabel: 'Explain Resume Section',
    nextSection: 'contact',
    defaultState: 'idle',
    accessory: 'scarf',
    facing: -0.24,
  },
  contact: {
    id: 'contact',
    label: 'Contact',
    actionLabel: 'Explain How to Contact',
    nextSection: 'home',
    defaultState: 'waving',
    accessory: 'scarf',
    facing: -0.2,
  },
};

export const PROJECT_ACCESSORY_MAP: Record<
  string,
  { label: string; accessory: ByteAccessoryKey; state: ByteAnimationState; explainState: ByteAnimationState }
> = {
  fancistore: {
    label: 'FanciStore',
    accessory: 'shopping_bag',
    state: 'idle',
    explainState: 'pointing',
  },
  datastow: {
    label: 'DataStow',
    accessory: 'data_laptop',
    state: 'coding',
    explainState: 'pointing',
  },
  'raitha-rakshe': {
    label: 'Raitha Rakshe',
    accessory: 'plant',
    state: 'idle',
    explainState: 'celebrating',
  },
  redflow: {
    label: 'RedFlow',
    accessory: 'health_badge',
    state: 'thoughtful',
    explainState: 'thoughtful',
  },
  cropconnect: {
    label: 'CropConnect',
    accessory: 'basket',
    state: 'idle',
    explainState: 'pointing',
  },
};
