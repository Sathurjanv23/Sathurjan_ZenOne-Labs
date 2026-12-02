import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { createHash } from 'crypto';
import { json } from 'express';
import helmet from 'helmet';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { AuthRateLimitGuard } from '../src/auth/auth-rate-limit.guard';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';

const APP_ORIGIN = 'http://localhost:3000';

function assertDisposableTestDatabase(url: string): void {
  const isLocal = url.includes('localhost') || url.includes('127.0.0.1');
  const isTestDb = url.includes('_test') || url.includes('test');
  if (!isLocal && !isTestDb) {
    throw new Error(
      'Refusing to run destructive integration tests against a non-test database URL',
    );
  }
}

describe('TaskFlow API Integration (PostgreSQL)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let rateLimitGuard: AuthRateLimitGuard;

  beforeAll(async () => {
    const dbUrl =
      process.env.TEST_DATABASE_URL ||
      process.env.DATABASE_URL ||
      'postgresql://taskflow:change-me-local-dev-only@localhost:5432/taskflow_test';

    assertDisposableTestDatabase(dbUrl);

    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = dbUrl;
    process.env.DIRECT_URL = dbUrl;
    process.env.APP_ORIGIN = APP_ORIGIN;
    process.env.SWAGGER_ENABLED = 'false';
    process.env.AUTH_RATE_LIMIT_MAX = '5';
    process.env.AUTH_RATE_LIMIT_WINDOW_MS = '60000';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(helmet());
    app.use(cookieParser());
    app.use(json({ limit: '100kb' }));
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());

    await app.init();

    dataSource = app.get(DataSource);
    await dataSource.runMigrations();
    rateLimitGuard = app.get(AuthRateLimitGuard);
  }, 30000);

  beforeEach(async () => {
    rateLimitGuard.reset();
    await dataSource.query('TRUNCATE TABLE sessions, tasks, users CASCADE');
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  async function registerAndLogin(
    email: string,
    password = 'valid-password-123',
  ): Promise<{ cookie: string; userId: string }> {
    const reg = await request(app.getHttpServer())
      .post('/auth/register')
      .set('Origin', APP_ORIGIN)
      .send({ email, password })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Origin', APP_ORIGIN)
      .send({ email, password })
      .expect(200);

    const setCookie = login.headers['set-cookie'] as unknown as string[];
    const cookie = setCookie[0].split(';')[0];
    return { cookie, userId: reg.body.id as string };
  }

  describe('Authentication & Security', () => {
    it('registers a user, normalizes email, hashes password with Argon2id, and omits secrets', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', APP_ORIGIN)
        .send({
          email: '  Alice.Example@Example.COM ',
          password: 'secure-password-1234',
        })
        .expect(201);

      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.headers['set-cookie']).toBeUndefined();
      expect(res.body).toEqual({
        id: expect.any(String),
        email: 'alice.example@example.com',
        role: 'USER',
      });
      expect(res.body.passwordHash).toBeUndefined();

      const rows = (await dataSource.query(
        'SELECT email, password_hash, role FROM users WHERE id = $1',
        [res.body.id],
      )) as Array<{ email: string; password_hash: string; role: string }>;

      expect(rows).toHaveLength(1);
      expect(rows[0].email).toBe('alice.example@example.com');
      expect(rows[0].password_hash).toMatch(/^\$argon2id\$/);
      expect(rows[0].password_hash).not.toBe('secure-password-1234');
      expect(rows[0].role).toBe('USER');
    });

    it('rejects invalid email, short password, client-supplied role, and unknown fields', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', APP_ORIGIN)
        .send({ email: 'not-an-email', password: 'valid-password-123' })
        .expect(400);

      await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', APP_ORIGIN)
        .send({ email: 'short@example.com', password: 'short' })
        .expect(400);

      await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', APP_ORIGIN)
        .send({
          email: 'admin-attempt@example.com',
          password: 'valid-password-123',
          role: 'ADMIN',
        })
        .expect(400);
    });

    it('returns 409 on duplicate email and handles concurrent duplicate registration safely', async () => {
      const payload = {
        email: 'dup@example.com',
        password: 'valid-password-123',
      };

      const [r1, r2] = await Promise.all([
        request(app.getHttpServer())
          .post('/auth/register')
          .set('Origin', APP_ORIGIN)
          .send(payload),
        request(app.getHttpServer())
          .post('/auth/register')
          .set('Origin', APP_ORIGIN)
          .send({ ...payload, email: 'DUP@Example.com' }),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([201, 409]);
    });

    it('logs in, sets secure cookie attributes, stores SHA-256 token hash, and supports /auth/me + /auth/logout', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .set('Origin', APP_ORIGIN)
        .send({ email: 'bob@example.com', password: 'valid-password-123' })
        .expect(201);

      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', APP_ORIGIN)
        .send({ email: 'BOB@example.com', password: 'valid-password-123' })
        .expect(200);

      expect(loginRes.headers['cache-control']).toBe('no-store');
      expect(loginRes.body.token).toBeUndefined();

      const setCookies = loginRes.headers['set-cookie'] as unknown as string[];
      expect(setCookies).toBeDefined();
      const rawSetCookie = setCookies[0];
      expect(rawSetCookie).toContain('taskflow_session=');
      expect(rawSetCookie).toContain('HttpOnly');
      expect(rawSetCookie).toContain('SameSite=Lax');
      expect(rawSetCookie).toContain('Path=/');

      const cookiePair = rawSetCookie.split(';')[0];
      const rawToken = cookiePair.split('=')[1];
      const expectedHash = createHash('sha256').update(rawToken).digest('hex');

      const sessionRows = (await dataSource.query(
        'SELECT token_hash FROM sessions WHERE user_id = $1',
        [loginRes.body.id],
      )) as Array<{ token_hash: string }>;
      expect(sessionRows).toHaveLength(1);
      expect(sessionRows[0].token_hash).toBe(expectedHash);
      expect(sessionRows[0].token_hash).not.toBe(rawToken);

      const meRes = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', cookiePair)
        .expect(200);
      expect(meRes.body).toEqual({
        id: loginRes.body.id,
        email: 'bob@example.com',
        role: 'USER',
      });

      const logoutRes = await request(app.getHttpServer())
        .post('/auth/logout')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookiePair)
        .expect(204);
      expect(logoutRes.headers['set-cookie'][0]).toContain(
        'taskflow_session=;',
      );

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', cookiePair)
        .expect(401);
    });

    it('rejects wrong password, unknown account, missing session, and expired session with 401', async () => {
      const { cookie, userId } = await registerAndLogin('carol@example.com');

      const badPass = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', APP_ORIGIN)
        .send({ email: 'carol@example.com', password: 'wrong-password-123' })
        .expect(401);

      const unknown = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', APP_ORIGIN)
        .send({
          email: 'nobody@example.com',
          password: 'wrong-password-123',
        })
        .expect(401);

      expect(badPass.body.message).toBe(unknown.body.message);

      await request(app.getHttpServer()).get('/auth/me').expect(401);

      await dataSource.query(
        "UPDATE sessions SET expires_at = NOW() - INTERVAL '1 hour' WHERE user_id = $1",
        [userId],
      );

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', cookie)
        .expect(401);
    });

    it('rejects missing, null, and untrusted Origin headers on auth mutations with 403', async () => {
      for (const path of ['/auth/register', '/auth/login', '/auth/logout']) {
        await request(app.getHttpServer()).post(path).send({}).expect(403);
        await request(app.getHttpServer())
          .post(path)
          .set('Origin', 'null')
          .send({})
          .expect(403);
        await request(app.getHttpServer())
          .post(path)
          .set('Origin', 'https://attacker.example.com')
          .send({})
          .expect(403);
      }
    });

    it('throttles repeated login attempts with 429 and Retry-After', async () => {
      for (let i = 0; i < 10; i += 1) {
        await request(app.getHttpServer())
          .post('/auth/login')
          .set('Origin', APP_ORIGIN)
          .send({
            email: 'throttle@example.com',
            password: 'wrong-password-123',
          })
          .expect(401);
      }

      const throttled = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', APP_ORIGIN)
        .send({
          email: 'throttle@example.com',
          password: 'wrong-password-123',
        })
        .expect(429);

      expect(throttled.headers['retry-after']).toBeDefined();
      expect(throttled.body.code).toBe('RATE_LIMITED');
    });
  });

  describe('Tasks CRUD & Ownership Protection', () => {
    it('rejects unauthenticated access and invalid Origin on task mutations', async () => {
      await request(app.getHttpServer()).get('/tasks').expect(401);
      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .send({ title: 'Test', dueDate: '2026-12-05' })
        .expect(401);

      const { cookie } = await registerAndLogin('origin-task@example.com');
      await request(app.getHttpServer())
        .post('/tasks')
        .set('Cookie', cookie)
        .send({ title: 'No Origin', dueDate: '2026-12-05' })
        .expect(403);
    });

    it('creates, retrieves, updates, lists with pagination/sorting, and deletes owned tasks', async () => {
      const { cookie } = await registerAndLogin('tasks-owner@example.com');

      const t1 = await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'Second due',
          dueDate: '2026-12-10',
        })
        .expect(201);

      expect(t1.body.status).toBe('TODO');
      expect(t1.body.description).toBe('');
      expect(t1.body.dueDate).toBe('2026-12-10');
      expect(t1.body.ownerId).toBeUndefined();

      const t2 = await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'First due',
          description: 'Urgent item',
          status: 'IN_PROGRESS',
          dueDate: '2026-12-03',
        })
        .expect(201);

      const fetched = await request(app.getHttpServer())
        .get(`/tasks/${t2.body.id}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(fetched.body.title).toBe('First due');

      const updated = await request(app.getHttpServer())
        .put(`/tasks/${t2.body.id}`)
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'First due updated',
          description: 'Completed item',
          status: 'COMPLETED',
          dueDate: '2026-12-04',
        })
        .expect(200);
      expect(updated.body.status).toBe('COMPLETED');
      expect(updated.body.dueDate).toBe('2026-12-04');

      const page1 = await request(app.getHttpServer())
        .get('/tasks?page=1&limit=1&sort=dueDate&order=asc')
        .set('Cookie', cookie)
        .expect(200);

      expect(page1.body.total).toBe(2);
      expect(page1.body.totalPages).toBe(2);
      expect(page1.body.items).toHaveLength(1);
      expect(page1.body.items[0].id).toBe(t2.body.id);

      await request(app.getHttpServer())
        .delete(`/tasks/${t2.body.id}`)
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/tasks/${t2.body.id}`)
        .set('Cookie', cookie)
        .expect(404);
    });

    it('validates task fields, UUIDs, calendar dates, and rejects ownerId injection', async () => {
      const { cookie, userId } = await registerAndLogin('validate@example.com');

      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'Injected owner',
          dueDate: '2026-12-05',
          ownerId: userId,
        })
        .expect(400);

      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'Bad leap day',
          dueDate: '2026-02-29',
        })
        .expect(400);

      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'Bad status',
          status: 'ARCHIVED',
          dueDate: '2026-12-05',
        })
        .expect(400);

      await request(app.getHttpServer())
        .get('/tasks/not-a-uuid')
        .set('Cookie', cookie)
        .expect(400);

      await request(app.getHttpServer())
        .get('/tasks/00000000-0000-4000-8000-000000000000')
        .set('Cookie', cookie)
        .expect(404);
    });

    it('enforces strict per-user ownership isolation (IDOR protection)', async () => {
      const userA = await registerAndLogin('usera@example.com');
      const userB = await registerAndLogin('userb@example.com');

      const createdByA = await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', userA.cookie)
        .send({ title: 'User A secret task', dueDate: '2026-12-05' })
        .expect(201);

      const listB = await request(app.getHttpServer())
        .get('/tasks')
        .set('Cookie', userB.cookie)
        .expect(200);
      expect(listB.body.items).toHaveLength(0);

      await request(app.getHttpServer())
        .get(`/tasks/${createdByA.body.id}`)
        .set('Cookie', userB.cookie)
        .expect(404);

      await request(app.getHttpServer())
        .put(`/tasks/${createdByA.body.id}`)
        .set('Origin', APP_ORIGIN)
        .set('Cookie', userB.cookie)
        .send({
          title: 'Hijacked',
          description: 'Nope',
          status: 'COMPLETED',
          dueDate: '2026-12-05',
        })
        .expect(404);

      await request(app.getHttpServer())
        .delete(`/tasks/${createdByA.body.id}`)
        .set('Origin', APP_ORIGIN)
        .set('Cookie', userB.cookie)
        .expect(404);

      const stillExistsForA = await request(app.getHttpServer())
        .get(`/tasks/${createdByA.body.id}`)
        .set('Cookie', userA.cookie)
        .expect(200);
      expect(stillExistsForA.body.title).toBe('User A secret task');
    });
  });

  function serverTodayYmd(): string {
    return new Date().toISOString().slice(0, 10);
  }

  function addDaysYmd(ymd: string, days: number): string {
    const [y, m, d] = ymd.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + days));
    return dt.toISOString().slice(0, 10);
  }

  describe('Dashboard Stats, Search & Filtering', () => {
    it('computes accurate owner-scoped task statistics including overdue, dueToday, upcoming, and completionPercentage', async () => {
      const userA = await registerAndLogin('stats-a@example.com');
      const userB = await registerAndLogin('stats-b@example.com');
      const today = serverTodayYmd();
      const overdueDate = addDaysYmd(today, -3);
      const completedPastDate = addDaysYmd(today, -10);
      const upcomingDate = addDaysYmd(today, 4);

      await dataSource.query(
        `INSERT INTO tasks (owner_id, title, description, status, due_date)
         VALUES ($1, 'Overdue Task', '', 'TODO', $2),
                ($1, 'Completed Past Task', '', 'COMPLETED', $3),
                ($4, 'User B Task', '', 'TODO', $2)`,
        [userA.userId, overdueDate, completedPastDate, userB.userId],
      );

      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', userA.cookie)
        .send({
          title: 'Due Today Task',
          status: 'IN_PROGRESS',
          dueDate: today,
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', userA.cookie)
        .send({
          title: 'Upcoming Task',
          status: 'TODO',
          dueDate: upcomingDate,
        })
        .expect(201);

      const statsRes = await request(app.getHttpServer())
        .get(`/tasks/stats?today=${today}`)
        .set('Cookie', userA.cookie)
        .expect(200);

      expect(statsRes.body).toEqual({
        total: 4,
        todo: 2,
        inProgress: 1,
        completed: 1,
        overdue: 1,
        dueToday: 1,
        upcoming: 1,
        completionPercentage: 25,
        today,
      });
    });

    it('filters tasks safely by search, wildcard escaping, status, dueFrom/dueTo, and overdue', async () => {
      const { cookie, userId } = await registerAndLogin('filter@example.com');
      const today = serverTodayYmd();
      const pastDate = addDaysYmd(today, -2);
      const futureDate = addDaysYmd(today, 9);

      await dataSource.query(
        `INSERT INTO tasks (owner_id, title, description, status, due_date)
         VALUES ($1, '100% Budget Review', 'Q4 audit_check', 'TODO', $2)`,
        [userId, pastDate],
      );

      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'Deploy API',
          description: 'Zero downtime',
          status: 'IN_PROGRESS',
          dueDate: futureDate,
        })
        .expect(201);

      const percentSearch = await request(app.getHttpServer())
        .get('/tasks?search=%25')
        .set('Cookie', cookie)
        .expect(200);
      expect(percentSearch.body.items).toHaveLength(1);
      expect(percentSearch.body.items[0].title).toBe('100% Budget Review');

      const sqlLikeSearch = await request(app.getHttpServer())
        .get('/tasks?search=1%27%20OR%20%271%27%3D%271')
        .set('Cookie', cookie)
        .expect(200);
      expect(sqlLikeSearch.body.items).toHaveLength(0);

      const statusRes = await request(app.getHttpServer())
        .get('/tasks?status=IN_PROGRESS')
        .set('Cookie', cookie)
        .expect(200);
      expect(statusRes.body.items).toHaveLength(1);
      expect(statusRes.body.items[0].title).toBe('Deploy API');

      const overdueRes = await request(app.getHttpServer())
        .get(`/tasks?overdue=true&today=${today}`)
        .set('Cookie', cookie)
        .expect(200);
      expect(overdueRes.body.items).toHaveLength(1);
      expect(overdueRes.body.items[0].title).toBe('100% Budget Review');

      await request(app.getHttpServer())
        .get(`/tasks?dueFrom=${futureDate}&dueTo=${today}`)
        .set('Cookie', cookie)
        .expect(400);
    });
  });

  describe('Task Due-Date Validation (Current & Future Only)', () => {
    it('rejects past dates on POST /tasks, accepts today and tomorrow, and preserves overdue task edits', async () => {
      const { cookie, userId } = await registerAndLogin('duedate@example.com');
      const today = serverTodayYmd();
      const yesterday = addDaysYmd(today, -1);
      const tomorrow = addDaysYmd(today, 1);
      const olderPast = addDaysYmd(today, -5);
      const anotherPast = addDaysYmd(today, -2);

      // Yesterday rejected
      const pastRes = await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({ title: 'Past task', dueDate: yesterday })
        .expect(400);
      expect(pastRes.body.fieldErrors?.dueDate).toContain(
        'Due date must be today or a future date.',
      );

      // Today accepted
      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({ title: 'Today task', dueDate: today })
        .expect(201);

      // Tomorrow accepted
      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({ title: 'Tomorrow task', dueDate: tomorrow })
        .expect(201);

      // Insert historical overdue task
      const inserted = (await dataSource.query(
        `INSERT INTO tasks (owner_id, title, description, status, due_date)
         VALUES ($1, 'Historical Overdue', 'Old desc', 'TODO', $2)
         RETURNING id`,
        [userId, olderPast],
      )) as { id: string }[];
      const overdueId = inserted[0].id;

      // Full PUT keeping unchanged past dueDate succeeds (title/description/status)
      const moved = await request(app.getHttpServer())
        .put(`/tasks/${overdueId}`)
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'Historical Overdue Updated',
          description: 'Still overdue',
          status: 'IN_PROGRESS',
          dueDate: olderPast,
        })
        .expect(200);
      expect(moved.body.status).toBe('IN_PROGRESS');
      expect(moved.body.dueDate).toBe(olderPast);

      // Marking overdue task COMPLETED succeeds
      const completed = await request(app.getHttpServer())
        .put(`/tasks/${overdueId}`)
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'Historical Overdue Updated',
          description: 'Done now',
          status: 'COMPLETED',
          dueDate: olderPast,
        })
        .expect(200);
      expect(completed.body.status).toBe('COMPLETED');

      // Changing dueDate to another past date is rejected
      const badUpdate = await request(app.getHttpServer())
        .put(`/tasks/${overdueId}`)
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'Historical Overdue Updated',
          description: 'Done now',
          status: 'COMPLETED',
          dueDate: anotherPast,
        })
        .expect(400);
      expect(badUpdate.body.fieldErrors?.dueDate).toContain(
        'Due date must be today or a future date.',
      );

      // Changing dueDate to tomorrow succeeds
      const rescheduled = await request(app.getHttpServer())
        .put(`/tasks/${overdueId}`)
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .send({
          title: 'Historical Overdue Updated',
          description: 'Rescheduled',
          status: 'TODO',
          dueDate: tomorrow,
        })
        .expect(200);
      expect(rescheduled.body.dueDate).toBe(tomorrow);
    });
  });

  describe('Admin RBAC Protection', () => {
    it('enforces 401 unauthenticated, 403 USER, and 200 ADMIN with safe user projection', async () => {
      await request(app.getHttpServer()).get('/admin/stats').expect(401);
      await request(app.getHttpServer()).get('/admin/users').expect(401);

      const standardUser = await registerAndLogin('normal-rbac@example.com');
      await request(app.getHttpServer())
        .get('/admin/stats')
        .set('Cookie', standardUser.cookie)
        .expect(403);
      await request(app.getHttpServer())
        .get('/admin/users')
        .set('Cookie', standardUser.cookie)
        .expect(403);

      const adminUser = await registerAndLogin('admin-rbac@example.com');
      await dataSource.query(
        `UPDATE users SET role = 'ADMIN' WHERE id = $1`,
        [adminUser.userId],
      );

      const statsRes = await request(app.getHttpServer())
        .get('/admin/stats')
        .set('Cookie', adminUser.cookie)
        .expect(200);
      expect(statsRes.body.adminCount).toBe(1);
      expect(statsRes.body.userCount).toBe(1);

      const usersRes = await request(app.getHttpServer())
        .get('/admin/users?search=normal-rbac')
        .set('Cookie', adminUser.cookie)
        .expect(200);
      expect(usersRes.body.items).toHaveLength(1);
      expect(usersRes.body.items[0].email).toBe('normal-rbac@example.com');
      expect(usersRes.body.items[0].passwordHash).toBeUndefined();

      // Admin cannot read another user's private tasks via /tasks or /tasks/:id
      const createdByStandard = await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', standardUser.cookie)
        .send({
          title: 'Private User Task',
          description: 'Confidential personal notes',
          dueDate: '2026-12-12',
        })
        .expect(201);

      const adminOwnTasks = await request(app.getHttpServer())
        .get('/tasks')
        .set('Cookie', adminUser.cookie)
        .expect(200);
      expect(adminOwnTasks.body.items).toHaveLength(0);

      await request(app.getHttpServer())
        .get(`/tasks/${createdByStandard.body.id}`)
        .set('Cookie', adminUser.cookie)
        .expect(404);
    });

    it('rotates and revokes prior session token on re-login', async () => {
      const first = await registerAndLogin('rotate@example.com');

      const reloginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', first.cookie)
        .send({
          email: 'rotate@example.com',
          password: 'valid-password-123',
        })
        .expect(200);

      const newCookie = reloginRes.headers['set-cookie'][0].split(';')[0];
      expect(newCookie).not.toBe(first.cookie);

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', first.cookie)
        .expect(401);

      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', newCookie)
        .expect(200);
    });

    it('preserves existing valid session when a subsequent login attempt fails with 401', async () => {
      const existing = await registerAndLogin('preserve-session@example.com');

      await request(app.getHttpServer())
        .post('/auth/login')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', existing.cookie)
        .send({
          email: 'preserve-session@example.com',
          password: 'wrong-password-attempt-123',
        })
        .expect(401);

      const meRes = await request(app.getHttpServer())
        .get('/auth/me')
        .set('Cookie', existing.cookie)
        .expect(200);
      expect(meRes.body.email).toBe('preserve-session@example.com');
    });

    it('validates X-Timezone header and falls back to UTC on invalid or oversized values', async () => {
      const { cookie } = await registerAndLogin('tz-header@example.com');
      const colomboParts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Colombo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      const colomboToday = `${colomboParts.find((p) => p.type === 'year')!.value}-${colomboParts.find((p) => p.type === 'month')!.value}-${colomboParts.find((p) => p.type === 'day')!.value}`;

      const created = await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .set('X-Timezone', 'Asia/Colombo')
        .send({ title: 'Colombo today task', dueDate: colomboToday })
        .expect(201);
      expect(created.body.dueDate).toBe(colomboToday);

      const utcToday = new Date().toISOString().slice(0, 10);
      await request(app.getHttpServer())
        .post('/tasks')
        .set('Origin', APP_ORIGIN)
        .set('Cookie', cookie)
        .set('X-Timezone', 'X'.repeat(128))
        .send({ title: 'Oversized tz fallback task', dueDate: utcToday })
        .expect(201);
    });
  });
});
