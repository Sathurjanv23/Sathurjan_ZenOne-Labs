import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  Columns3,
  KeyRound,
  Lock,
  Search,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { LandingHeader } from '@/features/landing/landing-header';
import { LandingHeroActions } from '@/features/landing/landing-hero-actions';

const FEATURES = [
  {
    title: 'Smart Task Management',
    description:
      'Create, edit, organize and complete tasks with clear statuses and due dates.',
    icon: CheckSquare,
  },
  {
    title: 'Visual Kanban Board',
    description:
      'Organize tasks visually across To Do, In Progress and Completed columns.',
    icon: Columns3,
  },
  {
    title: 'Personal Dashboard',
    description:
      'Track task statistics, completion progress, upcoming deadlines and overdue work.',
    icon: BarChart3,
  },
  {
    title: 'Search and Filters',
    description:
      'Find relevant tasks using search, status and due-date filters.',
    icon: Search,
  },
  {
    title: 'Secure Personal Workspace',
    description:
      'Keep task data private with authenticated sessions and ownership-based access control.',
    icon: Lock,
  },
  {
    title: 'Responsive Experience',
    description:
      'Access the workspace from desktop, tablet and mobile devices.',
    icon: Smartphone,
  },
];

const STEPS = [
  {
    step: 'Step 1',
    title: 'Create your account',
    description:
      'Register with your email and a strong password to create a private, isolated TaskFlow workspace.',
    icon: UserCheck,
  },
  {
    step: 'Step 2',
    title: 'Add and organize your tasks',
    description:
      'Capture tasks with descriptions and due dates, then manage them in your filtered task list or Kanban Board.',
    icon: Columns3,
  },
  {
    step: 'Step 3',
    title: 'Track progress and complete your work',
    description:
      'Monitor due-today and overdue indicators, move tasks to Completed, and watch your dashboard progress update.',
    icon: CheckCircle2,
  },
];

const SECURITY_CONTROLS = [
  {
    title: 'Secure password hashing',
    description:
      'Account credentials are protected with modern salted password hashing before storage.',
    icon: KeyRound,
  },
  {
    title: 'Protected authenticated sessions',
    description:
      'Server-backed HTTP-only sessions with automatic expiration and revocation on sign out.',
    icon: ShieldCheck,
  },
  {
    title: 'Private user-owned task data',
    description:
      'Every task query, filter, and statistic is strictly scoped to the authenticated owner.',
    icon: Lock,
  },
  {
    title: 'Role-based administrative authorization',
    description:
      'Administrative overview routes are restricted to verified administrator accounts.',
    icon: UserCheck,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <LandingHeader />

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="inline-flex items-center rounded-full border border-[var(--info-border)] bg-[var(--primary-soft)] px-3 py-1 text-xs font-semibold tracking-wider text-[var(--primary)] uppercase">
                YOUR PRODUCTIVITY WORKSPACE
              </p>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--text)] sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                Organize your work.
                <br />
                Make every task count.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
                Plan your priorities, visualize your progress and manage everyday
                tasks in one secure, organized workspace.
              </p>

              <LandingHeroActions />
            </div>

            {/* Illustrative Product Preview */}
            <div className="lg:col-span-6">
              <div
                aria-label="Illustrative TaskFlow workspace preview"
                className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-md)] sm:p-6"
              >
                <div className="mb-4 flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary-soft)]">
                      <CheckSquare
                        className="h-4 w-4 text-[var(--primary)]"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="text-sm font-semibold text-[var(--text)]">
                      Kanban Board
                    </span>
                  </div>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                    Illustrative preview
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--todo)]">
                        To Do
                      </span>
                      <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--muted)]">
                        2
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-2.5">
                        <p className="text-xs font-medium text-[var(--text)]">
                          Finalize Q4 sprint goals
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <span className="tabular-nums text-[var(--muted)]">
                            2026-12-03
                          </span>
                          <span className="rounded-full bg-[var(--warning-bg)] px-2 py-0.5 font-medium text-[var(--warning)]">
                            Due Today
                          </span>
                        </div>
                      </div>
                      <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-2.5">
                        <p className="text-xs font-medium text-[var(--text)]">
                          Prepare release checklist
                        </p>
                        <span className="mt-2 inline-block text-[11px] tabular-nums text-[var(--muted)]">
                          2026-12-06
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--primary)]">
                        In Progress
                      </span>
                      <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--muted)]">
                        1
                      </span>
                    </div>
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-2.5">
                      <p className="text-xs font-medium text-[var(--text)]">
                        Review API test coverage
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className="tabular-nums text-[var(--muted)]">
                          2026-12-04
                        </span>
                        <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 font-medium text-[var(--primary)]">
                          Upcoming
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--success)]">
                        Completed
                      </span>
                      <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--muted)]">
                        1
                      </span>
                    </div>
                    <div className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] p-2.5">
                      <p className="text-xs font-medium text-[var(--text)]">
                        Configure database backups
                      </p>
                      <span className="mt-2 inline-block rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--success)]">
                        Completed
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Showcase */}
        <section
          id="features"
          className="border-t border-[var(--border)] bg-[var(--surface)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
                Everything you need to stay on track
              </h2>
              <p className="mt-3 text-base text-[var(--muted)]">
                Focused tools for capturing work, tracking due dates, and
                completing priorities without clutter.
              </p>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-sm)]"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--primary-soft)] text-[var(--primary)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-[var(--text)]">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Product Preview Sections */}
        <section
          id="preview"
          className="border-t border-[var(--border)] bg-[var(--bg)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">
                  Dashboard overview
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                  See total, in-progress, completed, overdue, due-today, and
                  upcoming tasks at a glance, with clickable cards that filter
                  directly into your workspace.
                </p>
              </div>
              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-md)]">
                  <Image
                    src="/images/preview-dashboard.png"
                    alt="TaskFlow personal dashboard showing task statistics, completion rate, and upcoming tasks"
                    width={1280}
                    height={720}
                    className="h-auto w-full object-cover"
                  />
                </div>
              </div>
            </div>

            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="order-2 lg:order-1 lg:col-span-7">
                <div className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-md)]">
                  <Image
                    src="/images/preview-tasks.png"
                    alt="TaskFlow task management workspace with search, status filter, date range filter, and task table"
                    width={1280}
                    height={720}
                    className="h-auto w-full object-cover"
                  />
                </div>
              </div>
              <div className="order-1 lg:order-2 lg:col-span-5">
                <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">
                  Task list and filtering
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                  Search across titles and descriptions, narrow down by status
                  or due-date range, and switch seamlessly between the structured
                  task list and the visual Kanban Board.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-t border-[var(--border)] bg-[var(--surface)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
                How it works
              </h2>
              <p className="mt-3 text-base text-[var(--muted)]">
                Get started in minutes with a clear, structured workflow.
              </p>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-muted)] p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold tracking-wider text-[var(--primary)] uppercase">
                        {item.step}
                      </span>
                      <Icon
                        className="h-5 w-5 text-[var(--primary)]"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="mt-3 text-lg font-semibold text-[var(--text)]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Security & Privacy */}
        <section
          id="security"
          className="border-t border-[var(--border)] bg-[var(--bg)] py-16 sm:py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
                Built with privacy and security in mind
              </h2>
              <p className="mt-3 text-base text-[var(--muted)]">
                Your tasks belong exclusively to your account, protected by
                server-side session verification and ownership checks.
              </p>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {SECURITY_CONTROLS.map((ctrl) => {
                const Icon = ctrl.icon;
                return (
                  <div
                    key={ctrl.title}
                    className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-sm)]"
                  >
                    <Icon
                      className="h-5 w-5 text-[var(--primary)]"
                      aria-hidden="true"
                    />
                    <h3 className="mt-3 text-sm font-semibold text-[var(--text)]">
                      {ctrl.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
                      {ctrl.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t border-[var(--border)] bg-[var(--surface)] py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
              Ready to organize your work?
            </h2>
            <p className="mt-3 text-base text-[var(--muted)]">
              Start managing your tasks with TaskFlow.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--primary)] px-6 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] shadow-[var(--shadow-sm)] transition-colors hover:bg-[var(--primary-hover)]"
              >
                Get Started Free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-full border border-[var(--input-border)] bg-[var(--surface)] px-6 py-2.5 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--bg)] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--primary-soft)]">
              <CheckSquare
                className="h-4 w-4 text-[var(--primary)]"
                aria-hidden="true"
              />
            </span>
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">
                TaskFlow
              </p>
              <p className="text-xs text-[var(--muted)]">
                &copy; 2026 TaskFlow
              </p>
            </div>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-5 text-sm text-[var(--muted)]"
          >
            <a href="#features" className="hover:text-[var(--text)]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[var(--text)]">
              How It Works
            </a>
            <a href="#security" className="hover:text-[var(--text)]">
              Security
            </a>
            <Link href="/login" className="hover:text-[var(--text)]">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-[var(--text)]">
              Register
            </Link>
            <a
              href="https://github.com/Sathurjanv23/Sathurjan_ZenOne-Labs"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--text)]"
            >
              GitHub
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
