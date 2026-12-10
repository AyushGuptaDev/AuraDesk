import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { eq } from 'drizzle-orm';
import * as bcrypt from 'bcrypt';
import { DatabaseService } from '../database/database.service';
import { users } from '../database/schemas/users.schema';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { JwtPayload } from './auth.types';

const BCRYPT_ROUNDS = 12;
const BCRYPT_MAX_PASSWORD_BYTES = 72;
const ACCESS_TOKEN_SECONDS = 15 * 60;

type PublicUser = Pick<
  typeof users.$inferSelect,
  'id' | 'email' | 'displayName'
>;

@Injectable()
export class AuthService {
  constructor(
    private readonly database: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: RegisterDto) {
    if (Buffer.byteLength(input.password, 'utf8') > BCRYPT_MAX_PASSWORD_BYTES) {
      throw new BadRequestException('Password must be at most 72 UTF-8 bytes');
    }

    const email = this.normalizeEmail(input.email);
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    let user: PublicUser;

    try {
      const [created] = await this.database.db
        .insert(users)
        .values({
          email,
          passwordHash,
          displayName: input.displayName.trim(),
        })
        .returning({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
        });
      user = created;
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }

    return this.createTokenResponse(user);
  }

  async login(input: LoginDto) {
    if (Buffer.byteLength(input.password, 'utf8') > BCRYPT_MAX_PASSWORD_BYTES) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const email = this.normalizeEmail(input.email);
    const [user] = await this.database.db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.createTokenResponse(user);
  }

  async getProfile(userId: string) {
    const [user] = await this.database.db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  }

  private async createTokenResponse(user: PublicUser) {
    const accessToken = await this.jwtService.signAsync<JwtPayload>({
      sub: user.id,
    });
    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_SECONDS,
      user,
    };
  }

  private normalizeEmail(email: string): string {
    return email.trim().normalize('NFKC').toLowerCase();
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    );
  }
}
