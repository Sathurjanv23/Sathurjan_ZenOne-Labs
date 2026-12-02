'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CheckSquare,
  Columns3,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Shield,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
  { href: '/board', label: 'Kanban Board', icon: Columns3 },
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
    <div className="min-h-screen bg-[var(--bg)] lg:flex">
      {/* Mobile / Tablet header */}
      <header className="flex h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6 lg:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-[var(--text)]"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary-soft)]">
            <CheckSquare
              className="h-4 w-4 text-[var(--primary)]"
              aria-hidden="true"
            />
          </span>
          <span>TaskFlow</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--input-border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Mobile / Tablet navigation drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-sm)] sm:px-6 lg:hidden"
        >
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-10 items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                        : 'text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 border-t border-[var(--border)] pt-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-medium text-[var(--muted)]">
                {user.email}
              </p>
              {user.role === 'ADMIN' && <Badge variant="info">ADMIN</Badge>}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-2.5 w-full"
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
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] lg:flex">
        <div>
          <div className="flex h-16 items-center border-b border-[var(--border)] px-5">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-[var(--text)]"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary-soft)]">
                <CheckSquare
                  className="h-4 w-4 text-[var(--primary)]"
                  aria-hidden="true"
                />
              </span>
              <span>TaskFlow</span>
            </Link>
          </div>

          <nav aria-label="Primary navigation" className="p-3.5">
            <ul className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-10 items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="border-t border-[var(--border)] p-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <p
              className="truncate text-xs font-medium text-[var(--muted)]"
              title={user.email}
            >
              {user.email}
            </p>
            {user.role === 'ADMIN' && <Badge variant="info">ADMIN</Badge>}
          </div>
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

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden h-16 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-8 lg:flex">
          <p className="text-sm font-medium text-[var(--muted)]">
            Workspace
          </p>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[var(--muted)]">
              {user.email}
            </span>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
