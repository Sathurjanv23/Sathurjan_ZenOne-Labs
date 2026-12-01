import * as argon2 from 'argon2';
import { z } from 'zod';
import dataSource from './data-source';
import { UserEntity } from './entities/user.entity';
import { UserRole } from './enums';

const adminEnvSchema = z.object({
  ADMIN_EMAIL: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'ADMIN_EMAIL is required')
    .max(254, 'ADMIN_EMAIL must be at most 254 characters')
    .email('ADMIN_EMAIL must be a valid email'),
  ADMIN_PASSWORD: z
    .string()
    .min(12, 'ADMIN_PASSWORD must be at least 12 characters')
    .max(128, 'ADMIN_PASSWORD must be at most 128 characters'),
});

async function provisionAdmin(): Promise<void> {
  const parsed = adminEnvSchema.safeParse({
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid admin provisioning configuration: ${details}`);
  }

  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = parsed.data;

  await dataSource.initialize();
  try {
    const usersRepo = dataSource.getRepository(UserEntity);
    const existing = await usersRepo.findOne({ where: { email } });

    if (existing) {
      if (existing.role !== UserRole.ADMIN) {
        throw new Error(
          `Refusing to silently promote existing non-admin account for ${email}`,
        );
      }
      console.log(`Admin account already provisioned for ${email}.`);
      return;
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });

    const admin = usersRepo.create({
      email,
      passwordHash,
      role: UserRole.ADMIN,
    });
    await usersRepo.save(admin);
    console.log(`Admin account provisioned for ${email}.`);
  } finally {
    await dataSource.destroy();
  }
}

provisionAdmin().catch((err: unknown) => {
  console.error(
    'Admin provisioning failed:',
    err instanceof Error ? err.message : 'Unknown error',
  );
  process.exit(1);
});
