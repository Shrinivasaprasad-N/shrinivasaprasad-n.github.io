export interface StatItem {
  value: string;
  label: string;
  detail: string;
}

export interface PhilosophyPrinciple {
  title: string;
  note: string;
}

export interface Profile {
  fullName: string;
  shortName: string;
  monogram: string;
  identities: string[];
  primaryTitle: string;
  location: string;
  email: string;
  phone: string;
  githubUrl: string;
  linkedinUrl: string;
  heroEyebrow: string;
  heroHeadingLines: string[];
  heroHighlightWords: string[];
  heroIntro: string;
  aboutHeading: string;
  aboutParagraphs: string[];
  aboutInterests: string[];
  aboutStats: StatItem[];
  philosophyHeading: string;
  philosophyPrinciples: PhilosophyPrinciple[];
  philosophyQuote: string;
  footerTagline: string;
  footerSignature: string;
  seoTitle: string;
  seoDescription: string;
  profilePhotoUrl: string | null;
  profilePhotoOriginal: string | null;
  profilePhotoUpdatedAt: string | null;
  updatedAt: string;
}

export interface ResumeFile {
  id: number;
  originalName: string;
  fileSize: number;
  mimeType: string;
  isActive: boolean;
  uploadedAt: string;
  previewUrl: string;
  downloadUrl: string;
}

export interface Experience {
  id: number;
  company: string;
  role: string;
  duration: string;
  location: string;
  companySummary: string;
  responsibilities: string[];
  linkedProjectSlugs: string[];
  displayOrder: number;
}

export interface Education {
  id: number;
  degree: string;
  institution: string;
  university: string;
  duration: string;
  details: string;
  displayOrder: number;
}

export interface Certification {
  id: number;
  title: string;
  issuer: string;
  year: string;
  details: string;
  displayOrder: number;
}

export interface Project {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  tagline: string;
  description: string;
  techStack: string[];
  features: string[];
  contributions: string[];
  highlights: string[];
  liveUrl: string;
  liveLabel: string;
  githubUrl: string;
  playStoreUrl: string;
  visualTheme: string;
  screenshotUrl: string | null;
  screenshotOriginal: string | null;
  isFeatured: boolean;
  displayOrder: number;
  statusBadge: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Skill {
  id: number;
  name: string;
  category: string;
  skillType: 'practical' | 'foundational' | 'interest' | 'tool' | string;
  note: string;
  iconKey: string;
  displayOrder: number;
}

export interface LearningTopic {
  id: number;
  title: string;
  category: string;
  description: string;
  focusLevel: string;
  displayOrder: number;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface ByteProjectMessage {
  primary: string;
  secondary: string;
}

export interface ByteExplanationEntry {
  title: string;
  overview: string;
  detailed: string;
  technical: string;
}

export interface ByteVoiceSettings {
  enabled: boolean;
  rate: number;
  volume?: number;
  preferredVoice: string;
}

export interface PronunciationEntry {
  term: string;
  pronunciation: string;
  ipa?: string;
  note?: string;
}

export interface ByteTTSStatus {
  activeProvider: 'azure' | 'elevenlabs' | 'google' | 'browser-fallback';
  configured: boolean;
  providers: Record<string, { configured: boolean; label: string; voices: string[] }>;
  note: string;
}

export interface ByteAnimationToggles {
  idle: boolean;
  walking: boolean;
  flying: boolean;
  landing: boolean;
  thinking: boolean;
  talking: boolean;
  pointing: boolean;
  waving: boolean;
  coding: boolean;
  reading: boolean;
  celebrating: boolean;
  thoughtful: boolean;
  sleeping: boolean;
}

export interface ByteSettings {
  enabled: boolean;
  autoIntro: boolean;
  interactiveMode: boolean;
  speechBubbles: boolean;
  sectionAnimations: boolean;
  movementMode?: 'flight' | 'corner' | 'static';
  cursorAwareness?: boolean;
  idleFrequency?: number;
  enableFlying: boolean;
  enableIdle: boolean;
  enableProjectAnimations: boolean;
  enableInteractionAnimations: boolean;
  enableMobileAnimations: boolean;
  introMode: 'auto' | 'click';
  introDelayMs: number;
  speechDurationMs: number;
  messageCooldownMs: number;
  characterScale: number;
  voice?: ByteVoiceSettings;
  pronunciationDictionary?: PronunciationEntry[];
  animations?: ByteAnimationToggles;
  explanations?: {
    sections: Record<string, ByteExplanationEntry>;
    projects: Record<string, ByteExplanationEntry>;
  };
  accessories: Record<string, boolean>;
  messages: {
    heroPrimary: string;
    heroSecondary: string;
    aboutPrimary: string;
    aboutSecondary: string;
    aboutExtra: string;
    experiencePrimary: string;
    experienceSecondary: string;
    skillsPrimary: string;
    skillsSecondary: string;
    learningPrimary: string;
    learningSecondary: string;
    philosophyPrimary: string;
    philosophySecondary: string;
    githubPrimary: string;
    resumePrimary: string;
    contactPrimary: string;
    contactSecondary: string;
    contactSuccess: string;
    projects: Record<string, ByteProjectMessage>;
  };
}

export interface PortfolioPayload {
  profile: Profile;
  activeResume: ResumeFile | null;
  experiences: Experience[];
  education: Education[];
  certifications: Certification[];
  projects: Project[];
  skills: Skill[];
  learningTopics: LearningTopic[];
  byteSettings?: ByteSettings;
}

export interface GitHubRepo {
  id: number;
  name: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stargazersCount: number;
  forksCount: number;
  updatedAt: string;
  topics: string[];
}

export interface GitHubData {
  available: boolean;
  cached?: boolean;
  profile: {
    login: string;
    name?: string | null;
    bio?: string | null;
    avatarUrl?: string;
    htmlUrl: string;
    publicRepos?: number;
    followers?: number;
    following?: number;
  };
  repos: GitHubRepo[];
}

export interface AdminUser {
  id: number;
  username: string;
  email: string;
}

export interface AdminOverview {
  counts: {
    projects: number;
    featuredProjects: number;
    skills: number;
    experiences: number;
    learningTopics: number;
    resumes: number;
    messages: number;
    unreadMessages: number;
  };
  hasPhoto: boolean;
  photoName: string | null;
  activeResume: ResumeFile | null;
  profileUpdatedAt: string | null;
}
