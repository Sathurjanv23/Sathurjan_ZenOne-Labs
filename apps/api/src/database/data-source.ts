import { DataSource } from 'typeorm';
import { SessionEntity } from './entities/session.entity';
import { TaskEntity } from './entities/task.entity';
import { UserEntity } from './entities/user.entity';
import { InitialSchema1700000000000 } from './migrations/1700000000000-InitialSchema';
import { AddTasksCreatedAtIndex1700000001000 } from './migrations/1700000001000-AddTasksCreatedAtIndex';

const databaseUrl =
  process.env.DIRECT_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    'DIRECT_URL or DATABASE_URL must be set to initialize TypeORM DataSource',
  );
}

export default new DataSource({
  type: 'postgres',
  url: databaseUrl,
  entities: [UserEntity, TaskEntity, SessionEntity],
  migrations: [
    InitialSchema1700000000000,
    AddTasksCreatedAtIndex1700000001000,
  ],
  synchronize: false,
  logging: false,
});
