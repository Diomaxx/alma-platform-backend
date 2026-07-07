import { ConfigService } from '@nestjs/config';
import type { AuthenticatedUser } from './types/authenticated-request.type';
export declare class AuthService {
    private readonly configService;
    private readonly supabaseUrl;
    private readonly issuer;
    private readonly audience?;
    private joseModulePromise?;
    private jwks?;
    constructor(configService: ConfigService);
    verifyAccessToken(token: string): Promise<AuthenticatedUser>;
    private getJoseModule;
    private getJwks;
    private mapPayloadToUser;
    private asOptionalString;
    private asRecord;
}
