import { Injectable } from '@nestjs/common';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(private usersService: UsersService) {}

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

    return {
      success: true,
      message: 'Login success',
      user,
    };
  }
}