import { PrismaService } from '../database/prisma.service';
export declare class HealthController {
    private readonly prismaService;
    constructor(prismaService: PrismaService);
    check(): Promise<{
        status: string;
        service: string;
        database: string;
        timestamp: string;
    }>;
}
