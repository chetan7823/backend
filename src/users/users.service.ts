import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UserType } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findByDeviceId(deviceId: string) {
    return this.prisma.user.findUnique({ where: { deviceId } });
  }

  async createAnonymous(deviceId: string) {
    return this.prisma.user.create({
      data: { deviceId, type: UserType.ANONYMOUS },
    });
  }
}
