import { Request } from 'express';
import { User } from '@prisma/client';
export type TokenUser = {
    id: string;
    email?: string;
    role?: string;
    aud?: string | string[];
    appMetadata?: Record<string, unknown>;
    userMetadata?: Record<string, unknown>;
    claims: Record<string, unknown>;
};
export type AuthenticatedUser = TokenUser & {
    dbUser: User;
};
export type AuthenticatedRequest = Request & {
    user: AuthenticatedUser;
};
