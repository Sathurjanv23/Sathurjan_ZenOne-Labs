'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CheckSquare,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Shield,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useLogout } from '@/hooks/use-auth';
import { AuthUser } from '@/types/api';

interface AppShellProps {
  user: AuthUser;
  children: React.ReactNode;
}

const BASE_NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/tasks', label: 'My Tasks', icon: ListTodo },
];

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const logoutMutation = useLogout();
  const { showToast } = useToast();

  const navItems = React.useMemo(() => {
    if (user.role === 'ADMIN') {
      return [
        ...BASE_NAV_ITEMS,
        { href: '/admin', label: 'Admin', icon: Shield },
      ];
    }
    return BASE_NAV_ITEMS;
  }, [user.role]);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      showToast('Unable to sign out. Please try again.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] md:flex">
      {/* Mobile header */}
      <header className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-3 md:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-semibold text-[var(--text)]"
        >
          <CheckSquare
            className="h-5 w-5 text-[var(--primary)]"
            aria-hidden="true"
          />
          <span>TaskFlow</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] text-[var(--text)]"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="border-b border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-3 md:hidden"
        >
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex min-h-10 items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium ${
                      active
                        ? 'bg-[var(--surface-muted)] text-[var(--text)]'
                        : 'text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
            <p className="truncate text-xs text-[var(--muted)]">{user.email}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 w-full"
              onClick={handleLogout}
              isLoading={logoutMutation.isPending}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </nav>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--surface)] p-5 md:flex">
        <div>
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 px-2 text-lg font-semibold text-[var(--text)]"
          >
            <CheckSquare
              className="h-6 w-6 text-[var(--primary)]"
              aria-hidden="true"
            />
            <span>TaskFlow</span>
          </Link>

          <nav aria-label="Primary navigation" className="mt-8">
            <ul className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex min-h-10 items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium ${
                        active
                          ? 'bg-[var(--surface-muted)] text-[var(--text)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="border-t border-[var(--border-subtle)] pt-4">
          <p
            className="truncate px-1 text-xs font-medium text-[var(--muted)]"
            title={user.email}
          >
            {user.email}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3 w-full"
            onClick={handleLogout}
            isLoading={logoutMutation.isPending}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
