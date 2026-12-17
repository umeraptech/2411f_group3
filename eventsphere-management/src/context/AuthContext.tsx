import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppNotification, Exhibitor, User, UserRole } from '../types';
import { apiRequest, setAuthToken } from '../services/api';

interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  companyName?: string;
  password: string;
  confirmPassword: string;
  role: UserRole;
}

interface AuthContextValue {
  user: User | null;
  exhibitorProfile: Exhibitor | null;
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [exhibitorProfile, setExhibitorProfile] = useState<Exhibitor | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const data = await apiRequest<{ notifications: AppNotification[]; unreadCount: number }>('/api/notifications');
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore transient errors
    }
  }, [user]);

  const refreshProfile = useCallback(async () => {
    const data = await apiRequest<{ user: User; exhibitorProfile: Exhibitor | null }>('/api/auth/me');
    setUser(data.user);
    setExhibitorProfile(data.exhibitorProfile);
  }, []);

  useEffect(() => {
    if (!user) return;
    refreshNotifications();
    const timer = setInterval(refreshNotifications, 25000);
    return () => clearInterval(timer);
  }, [user, refreshNotifications]);

  const login = async (email: string, password: string): Promise<User> => {
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      if (res.user.role === 'exhibitor') {
        const me = await apiRequest<{ user: User; exhibitorProfile: Exhibitor | null }>('/api/auth/me');
        setExhibitorProfile(me.exhibitorProfile);
      } else {
        setExhibitorProfile(null);
      }
      return res.user;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload: RegisterPayload): Promise<User> => {
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setAuthToken(res.token);
      setUser(res.user);
      if (res.user.role === 'exhibitor') {
        const me = await apiRequest<{ user: User; exhibitorProfile: Exhibitor | null }>('/api/auth/me');
        setExhibitorProfile(me.exhibitorProfile);
      } else {
        setExhibitorProfile(null);
      }
      return res.user;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // proceed with client sign-out
    }
    setAuthToken(null);
    setUser(null);
    setExhibitorProfile(null);
    setNotifications([]);
    setUnreadCount(0);
  };

  const markNotificationRead = async (id: string) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' });
    await refreshNotifications();
  };

  const markAllNotificationsRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'PATCH' });
    await refreshNotifications();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        exhibitorProfile,
        notifications,
        unreadCount,
        loading,
        login,
        register,
        logout,
        refreshProfile,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
