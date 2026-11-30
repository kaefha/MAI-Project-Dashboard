'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import api from '@/lib/api';

interface User {
  id: string;
  username: string;
  email: string;
  name: string;
  role: string;
  phone?: string;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const BYPASS_USER: User = {
  id: 'bypass-admin',
  username: 'admin',
  email: 'admin@mai-nims.local',
  name: 'Super Admin',
  role: 'SUPER_ADMIN',
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(BYPASS_USER);
  const [token, setToken] = useState<string | null>('bypass-token');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('nims_token');
    const savedUser = localStorage.getItem('nims_user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    } else {
      setToken('bypass-token');
      setUser(BYPASS_USER);
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, _password: string) => {
    const cleanUsername = username.trim() || BYPASS_USER.username;
    const loggedInUser: User = {
      ...BYPASS_USER,
      username: cleanUsername,
      name: cleanUsername,
    };
    setToken('bypass-token');
    setUser(loggedInUser);
    localStorage.setItem('nims_token', 'bypass-token');
    localStorage.setItem('nims_user', JSON.stringify(loggedInUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('nims_token');
    localStorage.removeItem('nims_user');
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
