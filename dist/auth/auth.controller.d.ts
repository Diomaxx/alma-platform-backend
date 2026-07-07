import type { AuthenticatedUser } from './types/authenticated-request.type';
export declare class AuthController {
    getMe(user: AuthenticatedUser): {
        user: AuthenticatedUser;
    };
}
