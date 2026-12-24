import type {
  AdminOverview,
  AdminUser,
  ByteSettings,
  ByteTTSStatus,
  Certification,
  ContactMessage,
  Education,
  Experience,
  GitHubData,
  LearningTopic,
  PortfolioPayload,
  Profile,
  Project,
  ResumeFile,
  Skill,
} from '../types';

import {
  askStaticByte,
  getStaticGitHub,
  getStaticPortfolio,
  getStaticTTSStatus,
  submitStaticContact,
} from './staticAdapter';

const IS_STATIC_MODE = import.meta.env.VITE_STATIC_MODE === 'true';

const DEFAULT_HEADERS: Record<string, string> = {
  'X-Requested-With': 'XMLHttpRequest',
};

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...DEFAULT_HEADERS,
    ...((options.headers as Record<string, string>) || {}),
  };
  if (!isFormData && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : null;

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Public
  getPortfolio: () =>
    IS_STATIC_MODE ? getStaticPortfolio() : request<PortfolioPayload>('/api/portfolio'),
  getGitHub: () => (IS_STATIC_MODE ? getStaticGitHub() : request<GitHubData>('/api/github')),
  submitContact: (payload: { name: string; email: string; subject: string; message: string }) =>
    IS_STATIC_MODE
      ? submitStaticContact(payload)
      : request<{ success: boolean; message: string }>('/api/contact', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),

  // Auth
  me: () => request<{ authenticated: boolean; user: AdminUser | null }>('/api/auth/me'),
  login: (username: string, password: string) =>
    request<{ authenticated: boolean; user: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: () => request<{ success: boolean }>('/api/auth/logout', { method: 'POST' }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ success: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  // Admin Overview & Profile
  getOverview: () => request<AdminOverview>('/api/admin/overview'),
  updateProfile: (payload: Partial<Profile>) =>
    request<{ profile: Profile; message: string }>('/api/admin/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  uploadProfilePhoto: (file: File) => {
    const fd = new FormData();
    fd.append('photo', file);
    return request<{ profile: Profile; message: string }>('/api/admin/profile/photo', {
      method: 'POST',
      body: fd,
    });
  },
  deleteProfilePhoto: () =>
    request<{ profile: Profile; message: string }>('/api/admin/profile/photo', {
      method: 'DELETE',
    }),

  // Resumes
  listResumes: () => request<{ resumes: ResumeFile[] }>('/api/admin/resumes'),
  uploadResume: (file: File, setActive = true) => {
    const fd = new FormData();
    fd.append('resume', file);
    fd.append('setActive', String(setActive));
    return request<{ resume: ResumeFile; message: string }>('/api/admin/resumes', {
      method: 'POST',
      body: fd,
    });
  },
  activateResume: (id: number) =>
    request<{ resume: ResumeFile; message: string }>(`/api/admin/resumes/${id}/activate`, {
      method: 'POST',
    }),
  deleteResume: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/admin/resumes/${id}`, {
      method: 'DELETE',
    }),

  // Projects
  listProjects: () => request<{ projects: Project[] }>('/api/admin/projects'),
  createProject: (payload: Partial<Project>) =>
    request<{ project: Project; message: string }>('/api/admin/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProject: (id: number, payload: Partial<Project>) =>
    request<{ project: Project; message: string }>(`/api/admin/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  reorderProjects: (orderedIds: number[]) =>
    request<{ projects: Project[]; message: string }>('/api/admin/projects/reorder', {
      method: 'POST',
      body: JSON.stringify({ orderedIds }),
    }),
  deleteProject: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/admin/projects/${id}`, {
      method: 'DELETE',
    }),
  uploadProjectScreenshot: (id: number, file: File) => {
    const fd = new FormData();
    fd.append('screenshot', file);
    return request<{ project: Project; message: string }>(`/api/admin/projects/${id}/screenshot`, {
      method: 'POST',
      body: fd,
    });
  },
  deleteProjectScreenshot: (id: number) =>
    request<{ project: Project; message: string }>(`/api/admin/projects/${id}/screenshot`, {
      method: 'DELETE',
    }),

  // Skills
  listSkills: () => request<{ skills: Skill[] }>('/api/admin/skills'),
  createSkill: (payload: Partial<Skill>) =>
    request<{ skill: Skill; message: string }>('/api/admin/skills', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateSkill: (id: number, payload: Partial<Skill>) =>
    request<{ skill: Skill; message: string }>(`/api/admin/skills/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteSkill: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/admin/skills/${id}`, {
      method: 'DELETE',
    }),

  // Experience, Education, Certifications
  listExperiences: () =>
    request<{ experiences: Experience[]; education: Education[]; certifications: Certification[] }>(
      '/api/admin/experiences'
    ),
  createExperience: (payload: Partial<Experience>) =>
    request<{ experience: Experience; message: string }>('/api/admin/experiences', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateExperience: (id: number, payload: Partial<Experience>) =>
    request<{ experience: Experience; message: string }>(`/api/admin/experiences/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteExperience: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/admin/experiences/${id}`, {
      method: 'DELETE',
    }),
  createEducation: (payload: Partial<Education>) =>
    request<{ education: Education; message: string }>('/api/admin/education', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateEducation: (id: number, payload: Partial<Education>) =>
    request<{ education: Education; message: string }>(`/api/admin/education/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteEducation: (id: number) =>
    request<{ success: boolean }>(`/api/admin/education/${id}`, { method: 'DELETE' }),
  createCertification: (payload: Partial<Certification>) =>
    request<{ certification: Certification; message: string }>('/api/admin/certifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteCertification: (id: number) =>
    request<{ success: boolean }>(`/api/admin/certifications/${id}`, { method: 'DELETE' }),

  // Learning
  listLearning: () => request<{ learningTopics: LearningTopic[] }>('/api/admin/learning'),
  createLearning: (payload: Partial<LearningTopic>) =>
    request<{ learningTopic: LearningTopic; message: string }>('/api/admin/learning', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLearning: (id: number, payload: Partial<LearningTopic>) =>
    request<{ learningTopic: LearningTopic; message: string }>(`/api/admin/learning/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteLearning: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/admin/learning/${id}`, {
      method: 'DELETE',
    }),

  // Messages
  listMessages: () => request<{ messages: ContactMessage[] }>('/api/admin/messages'),
  toggleMessageRead: (id: number, isRead: boolean) =>
    request<{ success: boolean; isRead: boolean }>(`/api/admin/messages/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isRead }),
    }),
  deleteMessage: (id: number) =>
    request<{ success: boolean; message: string }>(`/api/admin/messages/${id}`, {
      method: 'DELETE',
    }),

  // BYTE Mascot Q&A, Neural TTS & Settings
  askByte: (payload: { question: string; activeSection: string; activeProject?: string | null }) =>
    IS_STATIC_MODE
      ? askStaticByte(payload)
      : request<{ answer: string; topic: string; animation: string; matched: boolean }>('/api/byte/ask', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
  getByteTTSStatus: () =>
    IS_STATIC_MODE ? getStaticTTSStatus() : request<ByteTTSStatus>('/api/byte/tts/status'),
  synthesizeByteTTS: (text: string) =>
    request<{
      provider: string;
      voice: string;
      mimeType: string;
      audioBase64: string | null;
      spokenText: string;
      note?: string;
    }>('/api/byte/tts', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),
  getByteSettings: () =>
    request<{ byteSettings: ByteSettings; updatedAt: string | null }>('/api/admin/byte-settings'),
  updateByteSettings: (byteSettings: ByteSettings) =>
    request<{ byteSettings: ByteSettings; updatedAt: string; message: string }>(
      '/api/admin/byte-settings',
      {
        method: 'PUT',
        body: JSON.stringify({ byteSettings }),
      }
    ),
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
