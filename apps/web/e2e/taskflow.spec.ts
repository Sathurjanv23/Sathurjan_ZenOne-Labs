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
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/login\?registered=1/);
    await expect(
      page.getByText(/account created\. sign in with your email and password\./i),
    ).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/login-desktop.png` });
    }

    await page.getByLabel(/^email$/i).fill(email);
    await page.getByLabel(/^password$/i).fill(password);
    await page.getByRole('button', { name: /^sign in$/i }).click();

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
    await createDialog.getByRole('button', { name: /create task/i }).click();

    await expect(createDialog).toBeHidden();
    await expect(page.getByText('E2E Task Alpha').first()).toBeVisible();

    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: `${SCREENSHOT_DIR}/tasks-desktop.png` });
    }

    // Edit title, description, due date
    await page
      .getByRole('button', { name: /edit e2e task alpha/i })
      .first()
      .click();
    const editDialog = page.getByRole('dialog');
    const titleInput = editDialog.getByLabel(/title/i);
    await expect(titleInput).toHaveValue('E2E Task Alpha');
    await titleInput.fill('E2E Task Updated');
    await expect(titleInput).toHaveValue('E2E Task Updated');
    await editDialog.getByLabel(/description/i).fill('Updated E2E description');
    await editDialog.getByLabel(/due date/i).fill('2026-12-20');
    await editDialog.getByRole('button', { name: /save changes/i }).click();

    await expect(editDialog).toBeHidden();
    await expect(page.getByText('E2E Task Updated').first()).toBeVisible();
    await expect(page.getByText('2026-12-20').first()).toBeVisible();

    // Change status to In Progress, then Completed
    const statusSelect = page
      .getByLabel(/change status for e2e task updated/i)
      .first();
    await statusSelect.selectOption('IN_PROGRESS');
    await expect(statusSelect).toHaveValue('IN_PROGRESS');

    await statusSelect.selectOption('COMPLETED');
    await expect(statusSelect).toHaveValue('COMPLETED');

    // Refresh and verify persistence
    await page.reload();
    await expect(page.getByText('E2E Task Updated').first()).toBeVisible();
    await expect(
      page.getByLabel(/change status for e2e task updated/i).first(),
    ).toHaveValue('COMPLETED');

    // Cancel deletion attempt
    await page
      .getByRole('button', { name: /delete e2e task updated/i })
      .first()
      .click();
    const alertDialog = page.getByRole('alertdialog');
    await expect(alertDialog).toBeVisible();
    await alertDialog.getByRole('button', { name: /cancel/i }).click();
    await expect(alertDialog).toBeHidden();
    await expect(page.getByText('E2E Task Updated').first()).toBeVisible();

    // Confirm deletion
    await page
      .getByRole('button', { name: /delete e2e task updated/i })
      .first()
      .click();
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: /delete task/i })
      .click();
    await expect(page.getByText('E2E Task Updated')).toHaveCount(0);

    // Log out and verify protected routes redirect to /login
    await page.getByRole('button', { name: /sign out/i }).first().click();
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
    await dialog.getByRole('button', { name: /create task/i }).click();
    await expect(page.getByText('User A Private Secret').first()).toBeVisible();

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
  });
});
