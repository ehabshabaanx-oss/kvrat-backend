import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      return {
        success: false,
        message: 'User not found',
      };
    }

    if (user.password !== password) {
      return {
        success: false,
        message: 'Wrong password',
      };
    }

    const payload = {
      email: user.email,
      sub: user.id,
    };

    return {
      success: true,
      access_token: this.jwtService.sign(payload),
    };
  }
}