// Supabase Client 配置
// 路径: supabase/lib/supabase-client.ts

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// 类型定义
export interface User {
  id: string
  email: string
  name: string
  avatar_url?: string
  plan: 'free' | 'pro' | 'enterprise'
  created_at: string
}

export interface Skill {
  id: string
  name: string
  name_en: string
  description: string
  category: 'dev' | 'office' | 'research' | 'business' | 'design'
  requires_auth: boolean
  version: string
  author: string
  rating: number
  downloads: number
}

export interface UserSkill {
  skill_id: string
  status: 'idle' | 'waking' | 'active'
  memory_usage: string
  is_favorite: boolean
  installed_at: string
}

// API 函数
export const authApi = {
  // 注册
  signUp: async (email: string, password: string, name: string) => {
    const response = await fetch(`${supabaseUrl}/functions/v1/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name })
    })
    return response.json()
  },

  // 登录
  signIn: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    if (error) throw error
    return data
  },

  // 登出
  signOut: async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },

  // 获取当前用户
  getCurrentUser: async () => {
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error) throw error
    return user
  }
}

export const skillsApi = {
  // 获取所有技能
  getAll: async () => {
    const response = await fetch(`${supabaseUrl}/functions/v1/skills`, {
      headers: {
        'apikey': supabaseAnonKey
      }
    })
    return response.json()
  },

  // 获取用户技能
  getUserSkills: async (token: string) => {
    const response = await fetch(`${supabaseUrl}/functions/v1/user-skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ action: 'list' })
    })
    return response.json()
  },

  // 安装技能
  installSkill: async (token: string, skillId: string) => {
    const response = await fetch(`${supabaseUrl}/functions/v1/user-skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ skill_id: skillId, status: 'active' })
    })
    return response.json()
  },

  // 收藏技能
  toggleFavorite: async (token: string, skillId: string, isFavorite: boolean) => {
    const response = await fetch(`${supabaseUrl}/functions/v1/user-skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ skill_id: skillId, is_favorite: isFavorite })
    })
    return response.json()
  }
}

export const apiKeysApi = {
  // 保存 API Key
  save: async (token: string, apiKey: string, service: string) => {
    const response = await fetch(`${supabaseUrl}/functions/v1/api-keys`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ action: 'save', api_key: apiKey, service })
    })
    return response.json()
  },

  // 获取 API Key 列表
  list: async (token: string) => {
    const response = await fetch(`${supabaseUrl}/functions/v1/api-keys`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ action: 'list' })
    })
    return response.json()
  },

  // 删除 API Key
  delete: async (token: string, service: string) => {
    const response = await fetch(`${supabaseUrl}/functions/v1/api-keys`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ action: 'delete', service })
    })
    return response.json()
  }
}
