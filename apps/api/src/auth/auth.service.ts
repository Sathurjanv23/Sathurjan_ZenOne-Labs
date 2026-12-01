import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { Repository } from 'typeorm';
import { SessionEntity } from '../database/entities/session.entity';
import { UserEntity } from '../database/entities/user.entity';
import { UsersService } from '../users/users.service';
import { SESSION_TTL_MS } from './cookie.config';
import { AuthUserResponseDto } from './dto/auth-user-response.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456, // 19 MiB (OWASP baseline)
  timeCost: 2,
  parallelism: 1,
} as const;

@Injectable()
export class AuthService {
  private dummyHashPromise: Promise<string> | null = null;

  constructor(
    private readonly usersService: UsersService,
    @InjectRepository(SessionEntity)
    private readonly sessionsRepository: Repository<SessionEntity>,
  ) {}

  async register(dto: RegisterDto): Promise<AuthUserResponseDto> {
    const passwordHash = await argon2.hash(dto.password, ARGON2_OPTIONS);
    const user = await this.usersService.createUser(dto.email, passwordHash);
    return this.toUserResponse(user);
  }

  async login(
    dto: LoginDto,
  ): Promise<{ user: AuthUserResponseDto; rawToken: string }> {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      const dummyHash = await this.getDummyHash();
      await argon2.verify(dummyHash, dto.password).catch(() => false);
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const validPassword = await argon2.verify(user.passwordHash, dto.password);
    if (!validPassword) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      });
    }

    const rawToken = randomBytes(32).toString('base64url');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    const session = this.sessionsRepository.create({
      userId: user.id,
      tokenHash,
      expiresAt,
    });
    await this.sessionsRepository.save(session);

    // Opportunistic bounded cleanup of expired sessions.
    await this.cleanupExpiredSessions(100);

    return {
      user: this.toUserResponse(user),
      rawToken,
    };
  }

  async validateSession(rawToken: string): Promise<AuthUserResponseDto | null> {
    if (!rawToken || rawToken.length < 16) {
      return null;
    }

    const tokenHash = this.hashToken(rawToken);
    const session = await this.sessionsRepository
      .createQueryBuilder('session')
      .innerJoinAndSelect('session.user', 'user')
      .where('session.tokenHash = :tokenHash', { tokenHash })
      .andWhere('session.expiresAt > :now', { now: new Date() })
      .getOne();

    if (!session || !session.user) {
      return null;
    }

    return this.toUserResponse(session.user);
  }

  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) {
      return;
    }
    const tokenHash = this.hashToken(rawToken);
    await this.sessionsRepository.delete({ tokenHash });
  }

  async cleanupExpiredSessions(limit = 500): Promise<number> {
    const expired = await this.sessionsRepository
      .createQueryBuilder('session')
      .select('session.id')
      .where('session.expiresAt <= :now', { now: new Date() })
      .orderBy('session.expiresAt', 'ASC')
      .limit(limit)
      .getMany();

    if (expired.length === 0) {
      return 0;
    }

    const ids = expired.map((s) => s.id);
    const result = await this.sessionsRepository.delete(ids);
    return result.affected ?? 0;
  }

  hashToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  private toUserResponse(user: UserEntity): AuthUserResponseDto {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }

  private getDummyHash(): Promise<string> {
    if (this.dummyHashPromise) {
      return this.dummyHashPromise;
    }
    const created = argon2.hash(
      'taskflow-dummy-password-for-timing-mitigation',
      ARGON2_OPTIONS,
    );
    this.dummyHashPromise = created;
    return created;
  }
}
