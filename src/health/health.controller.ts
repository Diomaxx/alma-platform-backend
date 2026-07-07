import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prismaService: PrismaService) {}

  @Get()
  async check() {
    await this.prismaService.$queryRaw`SELECT 1`;

    return {
      status: 'ok',
      service: 'alma-platform-backend',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  }
}
