'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { AuthGate } from './AuthGate';
import clsx from 'clsx';

const nav = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/patients', label: 'Patients' },
  { href: '/appointments', label: 'Appointments' },
  { href: '/opd-queue', label: 'OPD Queue' },
  { href: '/wards', label: 'Ward Board' },
  { href: '/billing', label: 'Billing' },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  return (
    <AuthGate>
      <div className="flex min-h-screen">
        <aside className="w-60 bg-slate-900 text-slate-100 flex flex-col">
          <div className="px-5 py-4 border-b border-slate-700">
            <div className="text-lg font-semibold">HMS</div>
            <div className="text-xs text-slate-400">Hospital Management</div>
          </div>
          <nav className="flex-1 px-2 py-3 space-y-1">
            {nav.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={clsx(
                  'block px-3 py-2 rounded text-sm',
                  pathname?.startsWith(n.href)
                    ? 'bg-brand text-white'
                    : 'text-slate-300 hover:bg-slate-800',
                )}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="px-4 py-3 border-t border-slate-700 text-xs">
            {user && (
              <div className="mb-2">
                <div className="font-medium">{user.firstName} {user.lastName}</div>
                <div className="text-slate-400">{user.role}</div>
              </div>
            )}
            <button
              className="text-slate-300 hover:text-white text-xs"
              onClick={() => {
                logout();
                router.replace('/login');
              }}
            >
              Sign out
            </button>
          </div>
        </aside>
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </AuthGate>
  );
}
