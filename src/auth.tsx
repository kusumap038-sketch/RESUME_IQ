import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

// ===== TYPES =====
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface AnalysisHistoryItem {
  id: string;
  timestamp: string;
  persona: string;
  personaName: string;
  matchScore: number;
  projectedScore: number;
  matchedKeywordsCount: number;
  missingKeywordsCount: number;
  strongestSections: string[];
  weakestSections: string[];
  feedbackCount: number;
  topFeedback: string;
  jdTitle: string; // First line of JD or extracted title
  skillGapsCount: number;
  // NOTE: We intentionally do NOT store resumeText or full JD for privacy
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => { success: boolean; error?: string };
  signup: (name: string, email: string, password: string) => { success: boolean; error?: string };
  logout: () => void;
  getHistory: () => AnalysisHistoryItem[];
  addToHistory: (item: Omit<AnalysisHistoryItem, 'id' | 'timestamp'>) => void;
  deleteHistoryItem: (id: string) => void;
  clearHistory: () => void;
}

// ===== SIMPLE HASH (not cryptographic — for demo purposes) =====
const simpleHash = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  // Mix with a salt for basic obfuscation
  const salted = `riq_${Math.abs(hash).toString(36)}_${str.length}`;
  return salted;
};

// ===== GENERATE UNIQUE ID =====
const generateId = (): string => {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 11)}`;
};

// ===== LOCAL STORAGE KEYS =====
const USERS_KEY = 'resumeiq_users';
const SESSION_KEY = 'resumeiq_session';
const HISTORY_KEY_PREFIX = 'resumeiq_history_';

// ===== STORAGE HELPERS =====
const getStoredUsers = (): Record<string, { id: string; name: string; email: string; passwordHash: string; createdAt: string }> => {
  try {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
};

const saveUsers = (users: Record<string, any>) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

const getSession = (): User | null => {
  try {
    const data = sessionStorage.getItem(SESSION_KEY);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

const saveSession = (user: User | null) => {
  if (user) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(SESSION_KEY);
  }
};

// ===== AUTH CONTEXT =====
const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

// ===== AUTH PROVIDER =====
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  console.log("[v0] AuthProvider mounting");
  const [user, setUser] = useState<User | null>(null);

  // Restore session on mount
  useEffect(() => {
    const savedSession = getSession();
    if (savedSession) {
      // Verify user still exists in storage
      const users = getStoredUsers();
      if (users[savedSession.email]) {
        setUser(savedSession);
      } else {
        saveSession(null);
      }
    }
  }, []);

  // Signup
  const signup = useCallback((name: string, email: string, password: string): { success: boolean; error?: string } => {
    const trimEmail = email.trim().toLowerCase();
    const trimName = name.trim();

    if (!trimName || trimName.length < 2) {
      return { success: false, error: 'Name must be at least 2 characters.' };
    }
    if (!trimEmail || !trimEmail.includes('@')) {
      return { success: false, error: 'Please enter a valid email address.' };
    }
    if (!password || password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }

    const users = getStoredUsers();
    if (users[trimEmail]) {
      return { success: false, error: 'An account with this email already exists. Please login instead.' };
    }

    const newUser: User = {
      id: generateId(),
      email: trimEmail,
      name: trimName,
      createdAt: new Date().toISOString(),
    };

    users[trimEmail] = {
      ...newUser,
      passwordHash: simpleHash(password),
    };

    saveUsers(users);
    saveSession(newUser);
    setUser(newUser);

    return { success: true };
  }, []);

  // Login
  const login = useCallback((email: string, password: string): { success: boolean; error?: string } => {
    const trimEmail = email.trim().toLowerCase();

    if (!trimEmail || !password) {
      return { success: false, error: 'Please enter both email and password.' };
    }

    const users = getStoredUsers();
    const storedUser = users[trimEmail];

    if (!storedUser) {
      return { success: false, error: 'No account found with this email. Please sign up first.' };
    }

    if (storedUser.passwordHash !== simpleHash(password)) {
      return { success: false, error: 'Incorrect password. Please try again.' };
    }

    const sessionUser: User = {
      id: storedUser.id,
      email: storedUser.email,
      name: storedUser.name,
      createdAt: storedUser.createdAt,
    };

    saveSession(sessionUser);
    setUser(sessionUser);

    return { success: true };
  }, []);

  // Logout
  const logout = useCallback(() => {
    saveSession(null);
    setUser(null);
  }, []);

  // Get analysis history for current user
  const getHistory = useCallback((): AnalysisHistoryItem[] => {
    if (!user) return [];
    try {
      const data = localStorage.getItem(HISTORY_KEY_PREFIX + user.id);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }, [user]);

  // Add analysis to history
  const addToHistory = useCallback((item: Omit<AnalysisHistoryItem, 'id' | 'timestamp'>) => {
    if (!user) return;
    const history = getHistory();
    const newItem: AnalysisHistoryItem = {
      ...item,
      id: generateId(),
      timestamp: new Date().toISOString(),
    };
    // Prepend (newest first), keep max 50 items
    const updated = [newItem, ...history].slice(0, 50);
    localStorage.setItem(HISTORY_KEY_PREFIX + user.id, JSON.stringify(updated));
  }, [user, getHistory]);

  // Delete a single history item
  const deleteHistoryItem = useCallback((id: string) => {
    if (!user) return;
    const history = getHistory();
    const updated = history.filter(item => item.id !== id);
    localStorage.setItem(HISTORY_KEY_PREFIX + user.id, JSON.stringify(updated));
  }, [user, getHistory]);

  // Clear all history
  const clearHistory = useCallback(() => {
    if (!user) return;
    localStorage.removeItem(HISTORY_KEY_PREFIX + user.id);
  }, [user]);

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    login,
    signup,
    logout,
    getHistory,
    addToHistory,
    deleteHistoryItem,
    clearHistory,
  };

  console.log("[v0] AuthProvider rendering with value");
  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
