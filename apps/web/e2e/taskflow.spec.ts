import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = process.env.E2E_SCREENSHOT_DIR;

function localTodayYmd(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

test.describe('TaskFlow End-to-End', () => {
  test('Scenario A & B: Authentication, session persistence, and full task lifecycle', async ({
    page,
  }) => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const email = `e2e-user-${suffix}@example.com`;
    const password = 'e2e-secure-password-123';

    // Scenario A: Registration -> Login -> Dashboard -> Refresh -> Logout
    await page.goto('/register');
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/register-desktop.png` });
    }

    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByLabel(/confirm password/i).fill(password);

    const registerResPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname === '/api/auth/register' &&
        res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /create account/i }).click();
    expect((await registerResPromise).status()).toBe(201);

    await expect(page).toHaveURL(/\/login\?registered=1/);
    await expect(
      page.getByText(/account created\. sign in with your email and password\./i),
    ).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/login-desktop.png` });
    }

    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);

    const loginResPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname === '/api/auth/login' &&
        res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /^sign in$/i }).click();
    expect((await loginResPromise).status()).toBe(200);

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByText(email).first()).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/dashboard-desktop.png` });
    }

    // Refresh browser and confirm session persists
    await page.reload();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    // Navigate to My Tasks
    await page.getByRole('link', { name: /my tasks/i }).click();
    await expect(page).toHaveURL(/\/tasks/);
    await expect(page.getByRole('heading', { name: 'My Tasks' })).toBeVisible();

    // Scenario B: Create task -> Edit -> Status updates -> Refresh -> Cancel delete -> Confirm delete
    await page.getByRole('button', { name: /new task/i }).first().click();
    const createDialog = page.getByRole('dialog');
    await createDialog.getByLabel(/title/i).fill('E2E Task Alpha');
    await createDialog.getByLabel(/description/i).fill('Initial E2E description');
    await createDialog.getByLabel(/due date/i).fill('2026-12-15');

    const createResPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname === '/api/tasks' &&
        res.request().method() === 'POST',
    );
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/create-dialog-desktop.png` });
    }
    await createDialog.getByRole('button', { name: /create task/i }).click();
    expect((await createResPromise).status()).toBe(201);

    await expect(createDialog).toBeHidden();
    const alphaRow = page.locator('tbody tr', { hasText: 'E2E Task Alpha' });
    await expect(alphaRow).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/tasks-desktop.png` });
    }

    // Edit title, description, due date
    await alphaRow.getByRole('button', { name: /edit e2e task alpha/i }).click();
    const editDialog = page.getByRole('dialog');
    const titleInput = editDialog.getByLabel(/title/i);
    await expect(titleInput).toHaveValue('E2E Task Alpha');
    await titleInput.fill('E2E Task Updated');
    await expect(titleInput).toHaveValue('E2E Task Updated');
    await editDialog.getByLabel(/description/i).fill('Updated E2E description');
    await editDialog.getByLabel(/due date/i).fill('2026-12-20');

    const updateResPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname.startsWith('/api/tasks/') &&
        res.request().method() === 'PUT',
    );
    await editDialog.getByRole('button', { name: /save changes/i }).click();
    expect((await updateResPromise).status()).toBe(200);

    await expect(editDialog).toBeHidden();
    const updatedRow = page.locator('tbody tr', { hasText: 'E2E Task Updated' });
    await expect(updatedRow).toBeVisible();
    await expect(updatedRow).toContainText('2026-12-20');

    // Change status to In Progress, then Completed
    const statusSelect = updatedRow.getByLabel(
      /change status for e2e task updated/i,
    );
    const statusProgressPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname.startsWith('/api/tasks/') &&
        res.request().method() === 'PUT',
    );
    await statusSelect.selectOption('IN_PROGRESS');
    expect((await statusProgressPromise).status()).toBe(200);
    await expect(statusSelect).toHaveValue('IN_PROGRESS');

    const statusCompletePromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname.startsWith('/api/tasks/') &&
        res.request().method() === 'PUT',
    );
    await statusSelect.selectOption('COMPLETED');
    expect((await statusCompletePromise).status()).toBe(200);
    await expect(statusSelect).toHaveValue('COMPLETED');

    // Refresh and verify persistence
    await page.reload();
    const persistedRow = page.locator('tbody tr', { hasText: 'E2E Task Updated' });
    await expect(persistedRow).toBeVisible();
    await expect(
      persistedRow.getByLabel(/change status for e2e task updated/i),
    ).toHaveValue('COMPLETED');

    // Cancel deletion attempt
    await persistedRow
      .getByRole('button', { name: /delete e2e task updated/i })
      .click();
    const alertDialog = page.getByRole('alertdialog');
    await expect(alertDialog).toBeVisible();
    await alertDialog.getByRole('button', { name: /cancel/i }).click();
    await expect(alertDialog).toBeHidden();
    await expect(persistedRow).toBeVisible();

    // Confirm deletion
    await persistedRow
      .getByRole('button', { name: /delete e2e task updated/i })
      .click();
    const deleteResPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname.startsWith('/api/tasks/') &&
        res.request().method() === 'DELETE',
    );
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: /delete task/i })
      .click();
    expect((await deleteResPromise).status()).toBe(204);
    await expect(
      page.locator('tbody tr', { hasText: 'E2E Task Updated' }),
    ).toHaveCount(0);

    // Log out and verify protected routes redirect to /login
    const logoutResPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname === '/api/auth/logout' &&
        res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /sign out/i }).first().click();
    expect((await logoutResPromise).status()).toBe(204);
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/tasks');
    await expect(page).toHaveURL(/\/login/);
  });

  test('Scenario C: Account isolation between User A and User B', async ({
    page,
  }) => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const emailA = `iso-a-${suffix}@example.com`;
    const emailB = `iso-b-${suffix}@example.com`;
    const password = 'iso-secure-password-123';

    // Register & login User A
    await page.goto('/register');
    await page.getByLabel(/^email$/i).fill(emailA);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByLabel(/confirm password/i).fill(password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/login\?registered=1/);

    await page.getByLabel(/^email$/i).fill(emailA);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.getByRole('link', { name: /my tasks/i }).click();
    await page.getByRole('button', { name: /new task/i }).first().click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/title/i).fill('User A Private Secret');
    await dialog.getByLabel(/due date/i).fill('2026-12-18');

    const createAResPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname === '/api/tasks' &&
        res.request().method() === 'POST',
    );
    await dialog.getByRole('button', { name: /create task/i }).click();
    expect((await createAResPromise).status()).toBe(201);

    await expect(dialog).toBeHidden();
    const secretRow = page.locator('tbody tr', {
      hasText: 'User A Private Secret',
    });
    await expect(secretRow).toBeVisible();

    const listRes = await page.evaluate(async () => {
      const res = await fetch('/api/tasks', { credentials: 'include' });
      return res.json();
    });
    const taskAId = listRes.items[0].id as string;

    // Logout User A
    await page.getByRole('button', { name: /sign out/i }).first().click();
    await expect(page).toHaveURL(/\/login/);

    // Register & login User B
    await page.goto('/register');
    await page.getByLabel(/^email$/i).fill(emailB);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByLabel(/confirm password/i).fill(password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/login\?registered=1/);

    await page.getByLabel(/^email$/i).fill(emailB);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.getByRole('link', { name: /my tasks/i }).click();
    await expect(page.getByText(/no tasks yet/i)).toBeVisible();
    await expect(page.getByText('User A Private Secret')).toHaveCount(0);

    // Direct API read by User B must return 404
    const crossStatus = await page.evaluate(async (id) => {
      const res = await fetch(`/api/tasks/${id}`, { credentials: 'include' });
      return res.status;
    }, taskAId);
    expect(crossStatus).toBe(404);
  });

  test('Scenario D: Responsive 360px mobile layout without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const email = `mobile-${suffix}@example.com`;
    const password = 'mobile-secure-password-123';

    await page.goto('/register');
    const regOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(regOverflow).toBe(false);

    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByLabel(/confirm password/i).fill(password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/login\?registered=1/);

    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Mobile hamburger nav opens
    await page.getByRole('button', { name: /open navigation menu/i }).click();
    await page.getByRole('link', { name: /my tasks/i }).click();
    await expect(page).toHaveURL(/\/tasks/);

    const tasksOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(tasksOverflow).toBe(false);

    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/tasks-mobile-360.png` });
    }

    // Verify 768px tablet layout has no horizontal overflow
    await page.setViewportSize({ width: 768, height: 900 });
    const tabletOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(tabletOverflow).toBe(false);
  });

  test('Scenario F: Dashboard stats, search/filter, due-date indicators, and RBAC denial', async ({
    page,
  }) => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const email = `phase4-${suffix}@example.com`;
    const password = 'phase4-secure-password-123';

    await page.goto('/register');
    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByLabel(/confirm password/i).fill(password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/login\?registered=1/);

    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Standard user must not see Admin nav link and /admin shows Access Denied
    await expect(page.getByRole('link', { name: /^admin$/i })).toHaveCount(0);

    const today = localTodayYmd();
    const yesterday = addDaysYmd(today, -1);
    const futureDate = addDaysYmd(today, 5);

    // Verify past due dates are disabled via min and rejected on submission
    await page.getByRole('link', { name: /my tasks/i }).click();
    await expect(page).toHaveURL(/\/tasks/);

    await page.getByRole('button', { name: /new task/i }).first().click();
    let dialog = page.getByRole('dialog');
    const dueDateInput = dialog.getByLabel(/due date/i);
    await expect(dueDateInput).toHaveAttribute('min', today);
    await dialog.getByLabel(/title/i).fill('Today Audit Report');
    await dueDateInput.fill(yesterday);
    await dialog.getByRole('button', { name: /create task/i }).click();
    await expect(
      dialog.getByText(/due date must be today or a future date\./i),
    ).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/past-due-date-validation.png` });
    }

    await dueDateInput.fill(today);
    await dialog.getByRole('button', { name: /create task/i }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: /new task/i }).first().click();
    dialog = page.getByRole('dialog');
    await dialog.getByLabel(/title/i).fill('Completed Archive Task');
    await dialog.getByLabel(/status/i).selectOption('COMPLETED');
    await dialog.getByLabel(/due date/i).fill(futureDate);
    await dialog.getByRole('button', { name: /create task/i }).click();
    await expect(dialog).toBeHidden();

    // Verify Due Today badge is visible
    await expect(page.locator('tbody').getByText('Due Today', { exact: true })).toBeVisible();

    // Filter by status COMPLETED and search
    await page.locator('#tasks-status-filter').selectOption('COMPLETED');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody').getByText('Completed Archive Task')).toBeVisible();

    await page.getByRole('button', { name: /clear filters/i }).click();
    await expect(page.locator('tbody tr')).toHaveCount(2);

    await page.getByLabel(/^search$/i).fill('Audit');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody').getByText('Today Audit Report')).toBeVisible();

    // Dashboard reflects 50% completion and overdue count
    await page.getByRole('link', { name: /dashboard/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText('50%')).toBeVisible();
    await expect(page.getByText('1 of 2 completed')).toBeVisible();

    // Navigating directly to /admin shows Access Denied and /api/admin/stats returns 403
    await page.goto('/admin');
    await expect(page.getByText(/access denied/i)).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/admin-denied-desktop.png` });
    }
    const adminApiStatus = await page.evaluate(async () => {
      const res = await fetch('/api/admin/stats', { credentials: 'include' });
      return res.status;
    });
    expect(adminApiStatus).toBe(403);
  });

  test('Scenario G: Landing page hero, anchors, Get Started CTA, and responsive mobile nav', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: /organize your work\./i }),
    ).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/landing-desktop.png` });
    }

    const featuresLink = page
      .getByRole('navigation', { name: /landing navigation/i })
      .getByRole('link', { name: /features/i });
    await featuresLink.click();
    await expect(page.locator('#features')).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/landing-features.png` });
    }

    await page.getByRole('link', { name: /get started free/i }).first().click();
    await expect(page).toHaveURL(/\/register/);

    // Responsive 360px mobile navigation & no horizontal overflow
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/');
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    await page.getByRole('button', { name: /open menu/i }).click();
    await expect(
      page.getByRole('navigation', { name: /mobile landing navigation/i }),
    ).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/landing-mobile.png` });
    }
  });

  test('Scenario H: Kanban Board drag-and-drop, status control, persistence, and sync', async ({
    page,
  }) => {
    const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const email = `kanban-${suffix}@example.com`;
    const password = 'kanban-secure-password-123';

    await page.goto('/register');
    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByLabel(/confirm password/i).fill(password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page).toHaveURL(/\/login\?registered=1/);

    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.getByRole('link', { name: /kanban board/i }).click();
    await expect(page).toHaveURL(/\/board/);

    await expect(page.getByTestId('kanban-count-TODO')).toHaveText('0');
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/kanban-empty-state.png` });
    }

    // Create task in To Do column
    await page.getByRole('button', { name: /add task to to do/i }).click();
    const createDialog = page.getByRole('dialog');
    await createDialog.getByLabel(/title/i).fill('Kanban Board Task');
    await createDialog
      .getByLabel(/description/i)
      .fill('Move across columns via DnD and select');
    await createDialog.getByLabel(/due date/i).fill('2026-12-18');
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/kanban-create-task.png` });
    }

    const createResPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname === '/api/tasks' &&
        res.request().method() === 'POST',
    );
    await createDialog.getByRole('button', { name: /create task/i }).click();
    expect((await createResPromise).status()).toBe(201);
    await expect(createDialog).toBeHidden();

    const todoCol = page.getByTestId('kanban-column-TODO');
    const inProgressCol = page.getByTestId('kanban-column-IN_PROGRESS');
    const completedCol = page.getByTestId('kanban-column-COMPLETED');

    await expect(todoCol.getByText('Kanban Board Task')).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/kanban-desktop.png` });
    }

    // Pointer-based drag-and-drop To Do -> In Progress
    const dragHandle = todoCol.getByRole('button', {
      name: /drag kanban board task/i,
    });
    const srcBox = await dragHandle.boundingBox();
    const dstBox = await inProgressCol.boundingBox();
    expect(srcBox).not.toBeNull();
    expect(dstBox).not.toBeNull();

    const movePutPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname.startsWith('/api/tasks/') &&
        res.request().method() === 'PUT',
    );
    await page.mouse.move(
      srcBox!.x + srcBox!.width / 2,
      srcBox!.y + srcBox!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      srcBox!.x + srcBox!.width / 2 + 12,
      srcBox!.y + srcBox!.height / 2,
      { steps: 3 },
    );
    await page.mouse.move(
      dstBox!.x + dstBox!.width / 2,
      dstBox!.y + dstBox!.height / 2,
      { steps: 10 },
    );
    await page.mouse.up();
    expect((await movePutPromise).status()).toBe(200);

    await expect(inProgressCol.getByText('Kanban Board Task')).toBeVisible();
    await expect(page.getByTestId('kanban-count-IN_PROGRESS')).toHaveText('1');

    // Accessible status select In Progress -> Completed
    const completePutPromise = page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname.startsWith('/api/tasks/') &&
        res.request().method() === 'PUT',
    );
    await inProgressCol
      .getByLabel(/change status for kanban board task/i)
      .selectOption('COMPLETED');
    expect((await completePutPromise).status()).toBe(200);

    await expect(completedCol.getByText('Kanban Board Task')).toBeVisible();
    await expect(page.getByTestId('kanban-count-COMPLETED')).toHaveText('1');
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/kanban-status-movement.png` });
    }

    // Reload and verify persisted in Completed
    await page.reload();
    await expect(completedCol.getByText('Kanban Board Task')).toBeVisible();

    // Tablet & Mobile responsive checks
    await page.setViewportSize({ width: 768, height: 900 });
    const tabletOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(tabletOverflow).toBe(false);
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/kanban-tablet.png` });
    }

    await page.setViewportSize({ width: 360, height: 780 });
    await page.getByRole('tab', { name: /completed/i }).click();
    await expect(completedCol.getByText('Kanban Board Task')).toBeVisible();
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/kanban-mobile.png` });
    }
    await page.setViewportSize({ width: 1280, height: 720 });

    // Verify sync in /tasks and /dashboard
    await page.goto('/tasks');
    await expect(page.locator('tbody tr', { hasText: 'Kanban Board Task' })).toBeVisible();
    await page.goto('/dashboard');
    await expect(page.getByText('100%')).toBeVisible();
    await expect(page.getByText('1 of 1 completed')).toBeVisible();

    // Return to /board, edit and delete task
    await page.goto('/board');
    await completedCol
      .getByRole('button', { name: /edit kanban board task/i })
      .click();
    const editDialog = page.getByRole('dialog');
    await editDialog.getByLabel(/title/i).fill('Kanban Board Task Edited');
    await editDialog.getByRole('button', { name: /save changes/i }).click();
    await expect(editDialog).toBeHidden();
    await expect(
      completedCol.getByText('Kanban Board Task Edited'),
    ).toBeVisible();

    await completedCol
      .getByRole('button', { name: /delete kanban board task edited/i })
      .click();
    const alertDialog = page.getByRole('alertdialog');
    await alertDialog.getByRole('button', { name: /delete task/i }).click();
    await expect(alertDialog).toBeHidden();
    await expect(page.getByTestId('kanban-count-COMPLETED')).toHaveText('0');
  });
});
