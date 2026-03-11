// AgentHub API Client
// Frontend-Backend Integration Layer
// 路径: src/lib/api.ts

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// Token management
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
  if (token) {
    localStorage.setItem('agenthub_token', token);
  } else {
    localStorage.removeItem('agenthub_token');
  }
}

export function getAuthToken(): string | null {
  if (!authToken) {
    authToken = localStorage.getItem('agenthub_token');
  }
  return authToken;
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
  };
}

export interface User {
  id: string;
  email: string;
  name?: string;
  avatar_url?: string;
  plan: string;
}

export interface Skill {
  id: string;
  name: string;
  name_en: string;
  description?: string;
  category: string;
  requires_auth: boolean;
  version: string;
  author?: string;
  rating: number;
  downloads: number;
  icon?: string;
}

export interface UserSkill {
  id: string;
  user_id: string;
  skill_id: string;
  status: 'idle' | 'waking' | 'active';
  memory_usage: string;
  is_favorite: boolean;
  installed_at: string;
  skill?: Skill;
}

export interface ApiKey {
  service: string;
  created_at: string;
}

// HTTP helper
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = getAuthToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: { message: data.error?.message || 'Request failed' },
      };
    }

    return data;
  } catch (error) {
    return {
      success: false,
      error: { message: error instanceof Error ? error.message : 'Network error' },
    };
  }
}

// Auth API
export const authApi = {
  register: async (email: string, password: string, name?: string) => {
    const result = await request<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    });

    if (result.success && result.data?.token) {
      setAuthToken(result.data.token);
    }
    return result;
  },

  login: async (email: string, password: string) => {
    const result = await request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    if (result.success && result.data?.token) {
      setAuthToken(result.data.token);
    }
    return result;
  },

  logout: () => {
    setAuthToken(null);
  },

  getCurrentUser: async () => {
    return request<{ user: User }>('/api/auth/me');
  },

  updateProfile: async (data: { name?: string; avatar_url?: string }) => {
    return request<{ user: User }>('/api/auth/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
};

// Skills API
export const skillsApi = {
  list: async (params?: { category?: string; search?: string; sort?: string }) => {
    const queryString = params
      ? '?' + new URLSearchParams(params as Record<string, string>).toString()
      : '';
    return request<{ skills: Skill[]; total: number }>(`/api/skills${queryString}`);
  },

  get: async (id: string) => {
    return request<{ skill: Skill }>(`/api/skills/${id}`);
  },

  create: async (skill: Partial<Skill>) => {
    return request<{ skill: Skill }>('/api/skills', {
      method: 'POST',
      body: JSON.stringify(skill),
    });
  },

  update: async (id: string, skill: Partial<Skill>) => {
    return request<{ skill: Skill }>(`/api/skills/${id}`, {
      method: 'PUT',
      body: JSON.stringify(skill),
    });
  },

  delete: async (id: string) => {
    return request<{ message: string }>(`/api/skills/${id}`, {
      method: 'DELETE',
    });
  },
};

// User Skills API
export const userSkillsApi = {
  list: async (params?: { status?: string; favorite?: boolean }) => {
    const queryString = params
      ? '?' + new URLSearchParams(params as unknown as Record<string, string>).toString()
      : '';
    return request<{ userSkills: UserSkill[]; total: number }>(`/api/user-skills${queryString}`);
  },

  install: async (skillId: string, status?: string, isFavorite?: boolean) => {
    return request<{ userSkill: UserSkill }>('/api/user-skills', {
      method: 'POST',
      body: JSON.stringify({ skill_id: skillId, status, is_favorite: isFavorite }),
    });
  },

  update: async (skillId: string, data: { status?: string; is_favorite?: boolean; memory_usage?: string }) => {
    return request<{ userSkill: UserSkill }>(`/api/user-skills/${skillId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  uninstall: async (skillId: string) => {
    return request<{ message: string }>(`/api/user-skills/${skillId}`, {
      method: 'DELETE',
    });
  },

  toggleFavorite: async (skillId: string, isFavorite: boolean) => {
    return request<{ userSkill: UserSkill }>(`/api/user-skills/${skillId}/favorite`, {
      method: 'POST',
      body: JSON.stringify({ is_favorite: isFavorite }),
    });
  },
};

// API Keys API
export const apiKeysApi = {
  list: async () => {
    return request<{ keys: ApiKey[] }>('/api/keys');
  },

  save: async (service: string, apiKey: string) => {
    return request<{ service: string }>('/api/keys', {
      method: 'POST',
      body: JSON.stringify({ service, api_key: apiKey }),
    });
  },

  get: async (service: string) => {
    return request<{ service: string; api_key: string }>(`/api/keys/${service}`);
  },

  delete: async (service: string) => {
    return request<{ message: string }>(`/api/keys/${service}`, {
      method: 'DELETE',
    });
  },
};

// Sync API
export const syncApi = {
  getData: async () => {
    return request<{ userSkills: UserSkill[]; source: 'cache' | 'database' }>('/api/sync');
  },

  sync: async (userSkills: Array<{ skill_id: string; status?: string; is_favorite?: boolean }>) => {
    return request<{ message: string; synced: number }>('/api/sync', {
      method: 'POST',
      body: JSON.stringify({ user_skills: userSkills }),
    });
  },

  recordUsage: async (
    skillId: string,
    usage: { prompt_tokens?: number; completion_tokens?: number; duration_ms?: number }
  ) => {
    return request<{ message: string }>('/api/sync/usage', {
      method: 'POST',
      body: JSON.stringify({ skill_id: skillId, ...usage }),
    });
  },
};

export default {
  auth: authApi,
  skills: skillsApi,
  userSkills: userSkillsApi,
  apiKeys: apiKeysApi,
  sync: syncApi,
};
