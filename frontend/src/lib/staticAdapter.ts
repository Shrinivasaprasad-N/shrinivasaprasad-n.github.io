import {
  DEFAULT_PROJECT_EXPLANATIONS,
  DEFAULT_SECTION_EXPLANATIONS,
} from '../config/byteConfig';
import type { ByteTTSStatus, GitHubData, PortfolioPayload } from '../types';

const GITHUB_USERNAME = 'Shrinivasaprasad-N';
const CONTACT_EMAIL = 'prasadshrinivas7@gmail.com';

export async function getStaticPortfolio(): Promise<PortfolioPayload> {
  const res = await fetch('./data/portfolio.json');
  if (!res.ok) {
    throw new Error(`Unable to load portfolio data (${res.status})`);
  }
  return (await res.json()) as PortfolioPayload;
}

export async function getStaticGitHub(): Promise<GitHubData> {
  try {
    const [profileRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USERNAME}`, {
        headers: { Accept: 'application/vnd.github+json' },
      }),
      fetch(`https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=8&type=owner`, {
        headers: { Accept: 'application/vnd.github+json' },
      }),
    ]);

    if (!profileRes.ok || !reposRes.ok) {
      throw new Error('GitHub API rate limit or unavailable');
    }

    const profileJson = await profileRes.json();
    const reposJson = (await reposRes.json()) as Array<Record<string, unknown>>;

    return {
      available: true,
      cached: false,
      profile: {
        login: String(profileJson.login || GITHUB_USERNAME),
        name: profileJson.name ? String(profileJson.name) : null,
        bio: profileJson.bio ? String(profileJson.bio) : null,
        avatarUrl: profileJson.avatar_url ? String(profileJson.avatar_url) : undefined,
        htmlUrl: String(profileJson.html_url || `https://github.com/${GITHUB_USERNAME}`),
        publicRepos: typeof profileJson.public_repos === 'number' ? profileJson.public_repos : undefined,
        followers: typeof profileJson.followers === 'number' ? profileJson.followers : undefined,
        following: typeof profileJson.following === 'number' ? profileJson.following : undefined,
      },
      repos: (Array.isArray(reposJson) ? reposJson : []).map((r) => ({
        id: Number(r.id),
        name: String(r.name || ''),
        description: r.description ? String(r.description) : null,
        htmlUrl: String(r.html_url || `https://github.com/${GITHUB_USERNAME}`),
        language: r.language ? String(r.language) : null,
        stargazersCount: typeof r.stargazers_count === 'number' ? r.stargazers_count : 0,
        forksCount: typeof r.forks_count === 'number' ? r.forks_count : 0,
        updatedAt: String(r.updated_at || ''),
        topics: Array.isArray(r.topics) ? r.topics.map(String) : [],
      })),
    };
  } catch {
    return {
      available: false,
      profile: {
        login: GITHUB_USERNAME,
        htmlUrl: `https://github.com/${GITHUB_USERNAME}`,
      },
      repos: [],
    };
  }
}

export async function submitStaticContact(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ success: boolean; message: string }> {
  const name = payload.name.trim();
  const email = payload.email.trim();
  const subject = payload.subject.trim() || `Portfolio Inquiry from ${name || 'Visitor'}`;
  const body = `Name: ${name}\nEmail: ${email}\n\n${payload.message.trim()}`;
  const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const link = document.createElement('a');
  link.href = mailtoUrl;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  return {
    success: true,
    message: `Your email app is opening with your message to ${CONTACT_EMAIL}. You can also email him directly anytime!`,
  };
}

export async function getStaticTTSStatus(): Promise<ByteTTSStatus> {
  return {
    activeProvider: 'browser-fallback',
    configured: false,
    providers: {},
    note: 'Using browser speech synthesis with pronunciation rules on GitHub Pages.',
  };
}

export async function askStaticByte(payload: {
  question: string;
  activeSection: string;
  activeProject?: string | null;
}): Promise<{ answer: string; topic: string; animation: string; matched: boolean }> {
  const q = (payload.question || '').trim();
  const topicFallback = payload.activeProject || payload.activeSection || 'home';
  if (!q) {
    return {
      answer: "Ask me anything about Shrinivasaprasad's experience, skills, or any of his five projects!",
      topic: topicFallback,
      animation: 'thinking',
      matched: false,
    };
  }

  const ql = q.toLowerCase();

  let explicitProject: string | null = null;
  if (/\bfancistore\b|\bboutique\b|\bfanci\s*store\b/.test(ql)) explicitProject = 'fancistore';
  else if (/\bdatastow\b|\bdata\s*stow\b|\belevate\s*karnataka\b/.test(ql)) explicitProject = 'datastow';
  else if (/\braitha\s*rakshe\b|\bplay\s*store\b/.test(ql)) explicitProject = 'raitha-rakshe';
  else if (/\bredflow\b|\bblood\s*bank\b|\bblood\s*stock\b|\b50\s*km\b/.test(ql)) explicitProject = 'redflow';
  else if (/\bcropconnect\b|\bcrop\s*connect\b|\bauction\b|\bbidding\b/.test(ql)) explicitProject = 'cropconnect';

  const targetProject =
    explicitProject ||
    (payload.activeProject &&
    payload.activeProject in DEFAULT_PROJECT_EXPLANATIONS &&
    /\b(this project|it|tech|technolog(?:y|ies)|stack|contribut|role|how does|purpose|database|work|feature|made|built)\b/.test(ql)
      ? payload.activeProject
      : null);

  if (targetProject) {
    const p = DEFAULT_PROJECT_EXPLANATIONS[targetProject];
    if (/\b(technolog(?:y|ies)|tech|stack|framework|database|language|built with|tools|backend|frontend)\b/.test(ql)) {
      return {
        answer: p.technical,
        topic: targetProject,
        animation: ['datastow', 'redflow', 'cropconnect'].includes(targetProject) ? 'coding' : 'pointing',
        matched: true,
      };
    }
    if (/\b(contribut|role|did he do|your contribution|his contribution|involvement|worked on)\b/.test(ql)) {
      return { answer: p.detailed, topic: targetProject, animation: 'talking', matched: true };
    }
    return {
      answer: `${p.overview}\n\n${p.detailed}`,
      topic: targetProject,
      animation: targetProject === 'redflow' ? 'thoughtful' : 'pointing',
      matched: true,
    };
  }

  const sectionMatchers: Array<[RegExp, keyof typeof DEFAULT_SECTION_EXPLANATIONS, string]> = [
    [/\b(experience|intern|internship|turya|company|job|work history)\b/, 'experience', 'coding'],
    [/\b(skill|language|python|django|flask|react|postgres|mongodb|sql|tool|stack)\b/, 'skills', 'coding'],
    [/\b(learn|study|linux|network|ccna|cyber|security|wireshark|nmap|burp|ctf|os|system design|dsa)\b/, 'learning', 'reading'],
    [/\b(about|who is|education|college|university|vtu|degree|gadag|student|tce|background)\b/, 'about', 'talking'],
    [/\b(resume|cv|pdf|download)\b/, 'resume', 'pointing'],
    [/\b(contact|email|phone|mobile|reach|linkedin|hire|message)\b/, 'contact', 'waving'],
    [/\b(github|repo|repository|open source|code)\b/, 'github', 'pointing'],
    [/\b(philosophy|motto|quote|dream|mindset)\b/, 'philosophy', 'celebrating'],
    [/\b(project|portfolio|what has he built|all projects)\b/, 'projects', 'pointing'],
  ];

  for (const [regex, key, anim] of sectionMatchers) {
    if (regex.test(ql)) {
      const s = DEFAULT_SECTION_EXPLANATIONS[key];
      return {
        answer: `${s.overview}\n\n${s.detailed}`,
        topic: key,
        animation: anim,
        matched: true,
      };
    }
  }

  if (/\b(hi|hello|hey|who are you|byte)\b/.test(ql)) {
    return {
      answer:
        "Hi there! I'm BYTE, Shrinivasaprasad's portfolio guide. Ask me about his internship at Turya Tech Solutions, his skills, learning tracks, or any of his five projects: FanciStore, DataStow, Raitha Rakshe, RedFlow, or CropConnect!",
      topic: topicFallback,
      animation: 'waving',
      matched: true,
    };
  }

  return {
    answer:
      "I only answer using verified details from Shrinivasaprasad's portfolio and resume, and I don't have information on that specific question. Try asking about FanciStore, DataStow, Raitha Rakshe, RedFlow, CropConnect, his internship, skills, or contact details!",
    topic: topicFallback,
    animation: 'thinking',
    matched: false,
  };
}
