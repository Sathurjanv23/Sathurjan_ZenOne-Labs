import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OriginGuard } from '../common/guards/origin.guard';
import { SessionEntity } from '../database/entities/session.entity';
import { UsersModule } from '../users/users.module';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SessionAuthGuard } from './session-auth.guard';

@Module({
  imports: [TypeOrmModule.forFeature([SessionEntity]), UsersModule],
  controllers: [AuthController],
  providers: [AuthService, SessionAuthGuard, OriginGuard, AuthRateLimitGuard],
  exports: [AuthService, SessionAuthGuard],
})
export class AuthModule {}
