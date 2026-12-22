import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import type { JwtPayload } from '../common/interfaces/authenticated-user.interface.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import { UsersService } from '../users/users.service.js';
import type { LoginResponseDto } from './dto/login-response.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

const SALT_ROUNDS = 10;

/** Hash sans compte associé, comparé quand l'e-mail est inconnu. */
const DUMMY_HASH =
  '$2b$10$91TJXLM4OHg1rawgq3NVK.BNytpjP5ftZ.Fz0xRHe/upIImMAc4Bu';

/** Inscription, connexion et création du JWT. */
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register({
    name,
    email,
    password,
    role,
  }: RegisterDto): Promise<UserResponseDto> {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await this.usersService.create({
      name,
      email,
      passwordHash,
      role,
    });
    return UserResponseDto.from(user);
  }

  async login({ email, password }: LoginDto): Promise<LoginResponseDto> {
    const user = await this.usersService.findByEmailWithPassword(email);

    // La comparaison a toujours lieu : le temps de réponse ne révèle pas si l'e-mail existe.
    const isValid = await bcrypt.compare(
      password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !isValid) {
      throw new UnauthorizedException('E-mail ou mot de passe incorrect');
    }

    const payload: JwtPayload = { sub: user.id, role: user.role };
    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: UserResponseDto.from(user),
    };
  }

  async getProfile(userId: string): Promise<UserResponseDto> {
    const user = await this.usersService.findById(userId);
    if (!user) throw new UnauthorizedException('Compte introuvable');
    return UserResponseDto.from(user);
  }
}
