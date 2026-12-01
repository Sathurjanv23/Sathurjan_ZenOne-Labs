import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { validateEnv } from './config/env.schema';
import { SessionEntity } from './database/entities/session.entity';
import { TaskEntity } from './database/entities/task.entity';
import { UserEntity } from './database/entities/user.entity';
import { InitialSchema1700000000000 } from './database/migrations/1700000000000-InitialSchema';
import { AddTasksCreatedAtIndex1700000001000 } from './database/migrations/1700000001000-AddTasksCreatedAtIndex';
import { HealthModule } from './health/health.module';
import { TasksModule } from './tasks/tasks.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.getOrThrow<string>('DATABASE_URL'),
        entities: [UserEntity, TaskEntity, SessionEntity],
        migrations: [
          InitialSchema1700000000000,
          AddTasksCreatedAtIndex1700000001000,
        ],
        synchronize: false,
        migrationsRun: false,
        extra: {
          max: 10,
          connectionTimeoutMillis: 5000,
          idleTimeoutMillis: 30000,
        },
      }),
    }),
    HealthModule,
    AuthModule,
    UsersModule,
    TasksModule,
    AdminModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
