import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(email: string, password: string, name: string) {
    const hash = await bcrypt.hash(password, 10);

    return this.prisma.user.create({
      data: { email, password: hash, name },
    });
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException();

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) throw new UnauthorizedException();

    const accessToken = this.jwt.sign(
      { sub: user.id, role: user.role },
      { secret: 'ACCESS_SECRET', expiresIn: '15m' },
    );

    const refreshToken = this.jwt.sign(
      { sub: user.id },
      { secret: 'REFRESH_SECRET', expiresIn: '7d' },
    );

    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshToken };
  }

  async refresh(oldToken: string) {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token: oldToken },
      include: { user: true },
    });

    if (!stored || stored.revoked) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    await this.prisma.refreshToken.update({
      where: { token: oldToken },
      data: { revoked: true },
    });

    const accessToken = this.jwt.sign(
      {
        sub: stored.user.id,
        role: stored.user.role,
      },
      {
        secret: 'ACCESS_SECRET',
        expiresIn: '15m',
      },
    );

    const newRefreshToken = this.jwt.sign(
      { sub: stored.user.id },
      {
        secret: 'REFRESH_SECRET',
        expiresIn: '7d',
      },
    );

    await this.prisma.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId: stored.user.id,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async me(userId: string) {
    return this.prisma.user.findUnique({ where: { id: userId } });
  }
}