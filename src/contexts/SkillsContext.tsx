// AgentHub Skills Context - Skill State Management
// 路径: src/contexts/SkillsContext.tsx

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { skillsApi, userSkillsApi, Skill, UserSkill } from '../lib/api';
import { wsService, wsEvents } from '../lib/websocket';

interface SkillsContextType {
  skills: Skill[];
  userSkills: UserSkill[];
  isLoading: boolean;
  error: string | null;
  selectedCategory: string;
  searchQuery: string;
  setSelectedCategory: (category: string) => void;
  setSearchQuery: (query: string) => void;
  installSkill: (skillId: string) => Promise<boolean>;
  uninstallSkill: (skillId: string) => Promise<boolean>;
  toggleFavorite: (skillId: string, isFavorite: boolean) => Promise<boolean>;
  refreshSkills: () => Promise<void>;
  refreshUserSkills: () => Promise<void>;
}

const SkillsContext = createContext<SkillsContextType | undefined>(undefined);

export function SkillsProvider({ children }: { children: ReactNode }) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [userSkills, setUserSkills] = useState<UserSkill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadSkills();
    loadUserSkills();
    setupWebSocketListeners();

    return () => {
      // Cleanup
    wsService.disconnect();
    };
  }, []);

  const setupWebSocketListeners = () => {
    // Connect to WebSocket
    wsService.connect();

    // Listen for skill updates
    wsEvents.onSkillUpdate((data: any) => {
      console.log('Skill update received:', data);
      loadUserSkills();
    });

    wsEvents.onSkillInstall((data: any) => {
      console.log('Skill installed:', data);
      loadUserSkills();
    });

    wsEvents.onSkillUninstall((data: any) => {
      console.log('Skill uninstalled:', data);
      loadUserSkills();
    });
  };

  const loadSkills = async () => {
    try {
      setIsLoading(true);
      const result = await skillsApi.list({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery || undefined,
      });

      if (result.success && result.data?.skills) {
        setSkills(result.data.skills);
      }
    } catch (err) {
      console.error('Failed to load skills:', err);
      setError('Failed to load skills');
    } finally {
      setIsLoading(false);
    }
  };

  const loadUserSkills = async () => {
    try {
      const result = await userSkillsApi.list();

      if (result.success && result.data?.userSkills) {
        setUserSkills(result.data.userSkills);
      }
    } catch (err) {
      console.error('Failed to load user skills:', err);
    }
  };

  const installSkill = async (skillId: string): Promise<boolean> => {
    try {
      const result = await userSkillsApi.install(skillId);

      if (result.success) {
        await loadUserSkills();
        // Notify via WebSocket
        wsService.send('skill-install', { skillId });
        return true;
      }
      return false;
    } catch (err) {
      console.error('Failed to install skill:', err);
      return false;
    }
  };

  const uninstallSkill = async (skillId: string): Promise<boolean> => {
    try {
      const result = await userSkillsApi.uninstall(skillId);

      if (result.success) {
        await loadUserSkills();
        // Notify via WebSocket
        wsService.send('skill-uninstall', { skillId });
        return true;
      }
      return false;
    } catch (err) {
      console.error('Failed to uninstall skill:', err);
      return false;
    }
  };

  const toggleFavorite = async (skillId: string, isFavorite: boolean): Promise<boolean> => {
    try {
      const result = await userSkillsApi.toggleFavorite(skillId, isFavorite);

      if (result.success) {
        await loadUserSkills();
        return true;
      }
      return false;
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
      return false;
    }
  };

  const refreshSkills = async () => {
    await loadSkills();
  };

  const refreshUserSkills = async () => {
    await loadUserSkills();
  };

  // Reload when filters change
  useEffect(() => {
    loadSkills();
  }, [selectedCategory, searchQuery]);

  return (
    <SkillsContext.Provider
      value={{
        skills,
        userSkills,
        isLoading,
        error,
        selectedCategory,
        searchQuery,
        setSelectedCategory,
        setSearchQuery,
        installSkill,
        uninstallSkill,
        toggleFavorite,
        refreshSkills,
        refreshUserSkills,
      }}
    >
      {children}
    </SkillsContext.Provider>
  );
}

export function useSkills() {
  const context = useContext(SkillsContext);
  if (context === undefined) {
    throw new Error('useSkills must be used within a SkillsProvider');
  }
  return context;
}
