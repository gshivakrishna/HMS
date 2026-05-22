'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { token } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (!token) router.replace('/login');
  }, [token, router]);
  if (!token) return null;
  return <>{children}</>;
}
