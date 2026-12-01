import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TaskStatus } from '../enums';
import { UserEntity } from './user.entity';

@Entity({ name: 'tasks' })
@Check(
  'chk_tasks_status',
  `"status" IN ('TODO', 'IN_PROGRESS', 'COMPLETED')`,
)
@Index('idx_tasks_owner_due_id', ['ownerId', 'dueDate', 'id'])
@Index('idx_tasks_owner_status_due_id', ['ownerId', 'status', 'dueDate', 'id'])
@Index('idx_tasks_owner_created_id', ['ownerId', 'createdAt', 'id'])
export class TaskEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'owner_id', type: 'uuid', nullable: false })
  ownerId!: string;

  @ManyToOne(() => UserEntity, (user) => user.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner?: UserEntity;

  @Column({ type: 'varchar', length: 120, nullable: false })
  title!: string;

  @Column({ type: 'varchar', length: 2000, nullable: false, default: '' })
  description!: string;

  @Column({
    type: 'varchar',
    length: 16,
    nullable: false,
    default: TaskStatus.TODO,
  })
  status!: TaskStatus;

  // Stored as SQL DATE and mapped as string (YYYY-MM-DD) to avoid timezone shifting.
  @Column({ name: 'due_date', type: 'date', nullable: false })
  dueDate!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz', nullable: false })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz', nullable: false })
  updatedAt!: Date;
}
