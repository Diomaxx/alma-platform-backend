import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UsersService } from '../../users/users.service';
import { AuthService } from '../auth.service';
export declare class SupabaseAuthGuard implements CanActivate {
    private readonly authService;
    private readonly usersService;
    private readonly reflector;
    constructor(authService: AuthService, usersService: UsersService, reflector: Reflector);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
