import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTasksCreatedAtIndex1700000001000 implements MigrationInterface {
  name = 'AddTasksCreatedAtIndex1700000001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE INDEX "idx_tasks_owner_created_id" ON "tasks" ("owner_id", "created_at", "id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS "idx_tasks_owner_created_id"
    `);
  }
}
