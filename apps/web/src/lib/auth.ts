'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Role } from '@hms/shared';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
}

interface AuthState {
  token: string | null;
  user: User | null;
  setSession: (token: string, user: User) => void;
  logout: () => void;
}

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setSession: (token, user) => {
        if (typeof window !== 'undefined') window.localStorage.setItem('hms.token', token);
        set({ token, user });
      },
      logout: () => {
        if (typeof window !== 'undefined') window.localStorage.removeItem('hms.token');
        set({ token: null, user: null });
      },
    }),
    { name: 'hms.auth' },
  ),
);
