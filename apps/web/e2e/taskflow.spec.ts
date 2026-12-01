import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = process.env.E2E_SCREENSHOT_DIR;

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

    // Create an overdue task and a completed task
    await page.getByRole('link', { name: /my tasks/i }).click();
    await expect(page).toHaveURL(/\/tasks/);

    await page.getByRole('button', { name: /new task/i }).first().click();
    let dialog = page.getByRole('dialog');
    await dialog.getByLabel(/title/i).fill('Overdue Audit Report');
    await dialog.getByLabel(/due date/i).fill('2020-01-15');
    await dialog.getByRole('button', { name: /create task/i }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: /new task/i }).first().click();
    dialog = page.getByRole('dialog');
    await dialog.getByLabel(/title/i).fill('Completed Archive Task');
    await dialog.getByLabel(/status/i).selectOption('COMPLETED');
    await dialog.getByLabel(/due date/i).fill('2026-12-20');
    await dialog.getByRole('button', { name: /create task/i }).click();
    await expect(dialog).toBeHidden();

    // Verify Overdue badge is visible
    await expect(page.locator('tbody').getByText('Overdue', { exact: true })).toBeVisible();

    // Filter by status COMPLETED and search
    await page.locator('#tasks-status-filter').selectOption('COMPLETED');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody').getByText('Completed Archive Task')).toBeVisible();

    await page.getByRole('button', { name: /clear filters/i }).click();
    await expect(page.locator('tbody tr')).toHaveCount(2);

    await page.getByLabel(/^search$/i).fill('Audit');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody').getByText('Overdue Audit Report')).toBeVisible();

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
});
