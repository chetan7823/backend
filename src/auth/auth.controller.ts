import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { IsString } from 'class-validator';

class AnonymousLoginDto {
  @IsString()
  deviceId: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('anonymous')
  anonymousLogin(@Body() dto: AnonymousLoginDto) {
    return this.auth.anonymousLogin(dto.deviceId);
  }
}
