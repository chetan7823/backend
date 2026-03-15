import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async anonymousLogin(deviceId: string) {
    let user = await this.users.findByDeviceId(deviceId);

    if (!user) {
      user = await this.users.createAnonymous(deviceId);
    }

    const payload = { sub: user.id, type: user.type };
    const accessToken = await this.jwt.signAsync(payload);

    return { user, accessToken };
  }
}
