import { Request } from 'express';
export type AuthenticatedUser = {
    id: string;
    email?: string;
    role?: string;
    aud?: string | string[];
    appMetadata?: Record<string, unknown>;
    userMetadata?: Record<string, unknown>;
    claims: Record<string, unknown>;
};
export type AuthenticatedRequest = Request & {
    user: AuthenticatedUser;
};
