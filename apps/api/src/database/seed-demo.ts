import * as argon2 from 'argon2';
import { z } from 'zod';
import { addDaysToYmd, getCalendarTodayYmd } from '../tasks/tasks.service';
import dataSource from './data-source';
import { TaskEntity } from './entities/task.entity';
import { UserEntity } from './entities/user.entity';
import { TaskStatus, UserRole } from './enums';

const demoEnvSchema = z.object({
  DEMO_EMAIL: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'DEMO_EMAIL is required')
    .max(254, 'DEMO_EMAIL must be at most 254 characters')
    .email('DEMO_EMAIL must be a valid email'),
  DEMO_PASSWORD: z
    .string()
    .min(12, 'DEMO_PASSWORD must be at least 12 characters')
    .max(128, 'DEMO_PASSWORD must be at most 128 characters'),
});

async function seedDemo(): Promise<void> {
  const parsed = demoEnvSchema.safeParse({
    DEMO_EMAIL: process.env.DEMO_EMAIL,
    DEMO_PASSWORD: process.env.DEMO_PASSWORD,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid demo seed configuration: ${details}`);
  }

  const { DEMO_EMAIL: email, DEMO_PASSWORD: password } = parsed.data;

  await dataSource.initialize();
  try {
    const usersRepo = dataSource.getRepository(UserEntity);
    const tasksRepo = dataSource.getRepository(TaskEntity);

    let demoUser = await usersRepo.findOne({ where: { email } });
    if (demoUser) {
      if (demoUser.role !== UserRole.USER) {
        throw new Error(
          `Refusing to seed demo tasks onto non-USER account ${email}`,
        );
      }
      console.log(`Demo USER account already exists for ${email}.`);
    } else {
      const passwordHash = await argon2.hash(password, {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      });

      demoUser = usersRepo.create({
        email,
        passwordHash,
        role: UserRole.USER,
      });
      demoUser = await usersRepo.save(demoUser);
      console.log(`Demo USER account created for ${email}.`);
    }

    const existingCount = await tasksRepo.count({
      where: { ownerId: demoUser.id },
    });
    if (existingCount > 0) {
      console.log(
        `Demo account already has ${existingCount} task(s); skipping seed to preserve data.`,
      );
      return;
    }

    const today = getCalendarTodayYmd('UTC');
    const seedTasks = [
      {
        ownerId: demoUser.id,
        title: 'Finalize Q4 sprint roadmap',
        description:
          'Align engineering milestones and review upcoming deliverables.',
        status: TaskStatus.TODO,
        dueDate: today,
      },
      {
        ownerId: demoUser.id,
        title: 'Prepare production release checklist',
        description:
          'Verify health endpoints, session cookie flags, and rollback steps.',
        status: TaskStatus.TODO,
        dueDate: addDaysToYmd(today, 2),
      },
      {
        ownerId: demoUser.id,
        title: 'Audit Kanban drag-and-drop accessibility',
        description:
          'Confirm keyboard move controls and status badges across viewports.',
        status: TaskStatus.IN_PROGRESS,
        dueDate: addDaysToYmd(today, 1),
      },
      {
        ownerId: demoUser.id,
        title: 'Document REST API pagination contracts',
        description:
          'Verify Swagger examples for GET /tasks and PUT /tasks/:id.',
        status: TaskStatus.IN_PROGRESS,
        dueDate: addDaysToYmd(today, 4),
      },
      {
        ownerId: demoUser.id,
        title: 'Verify PostgreSQL migration integrity',
        description:
          'Confirm schema indexes and foreign keys are applied cleanly.',
        status: TaskStatus.COMPLETED,
        dueDate: today,
      },
      {
        ownerId: demoUser.id,
        title: 'Configure CI quality gates',
        description:
          'Automated lint, typecheck, unit, integration, and Playwright E2E checks.',
        status: TaskStatus.COMPLETED,
        dueDate: addDaysToYmd(today, 3),
      },
    ];

    await tasksRepo.save(seedTasks.map((t) => tasksRepo.create(t)));
    console.log(`Seeded ${seedTasks.length} synthetic tasks for ${email}.`);
  } finally {
    await dataSource.destroy();
  }
}

seedDemo().catch((err: unknown) => {
  console.error(
    'Demo seeding failed:',
    err instanceof Error ? err.message : 'Unknown error',
  );
  process.exit(1);
});
