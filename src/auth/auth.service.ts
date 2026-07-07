import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthenticatedUser } from './types/authenticated-request.type';

type JoseModule = typeof import('jose');
type RemoteJwkSet = ReturnType<JoseModule['createRemoteJWKSet']>;

@Injectable()
export class AuthService {
  private readonly supabaseUrl: string;
  private readonly issuer: string;
  private readonly audience?: string;
  private joseModulePromise?: Promise<JoseModule>;
  private jwks?: RemoteJwkSet;

  constructor(private readonly configService: ConfigService) {
    this.supabaseUrl = this.configService.getOrThrow<string>('SUPABASE_URL');
    this.issuer = `${this.supabaseUrl}/auth/v1`;
    this.audience = this.configService.get<string>('SUPABASE_JWT_AUDIENCE');
  }

  async verifyAccessToken(token: string): Promise<AuthenticatedUser> {
    try {
      const jose = await this.getJoseModule();
      const jwks = await this.getJwks();
      const options = this.audience
        ? { issuer: this.issuer, audience: this.audience }
        : { issuer: this.issuer };

      const { payload } = await jose.jwtVerify(token, jwks, options);
      return this.mapPayloadToUser(payload as Record<string, unknown>);
    } catch {
      throw new UnauthorizedException('Invalid or expired Supabase access token');
    }
  }

  private async getJoseModule() {
    this.joseModulePromise ??= import('jose');
    return this.joseModulePromise;
  }

  private async getJwks() {
    if (this.jwks) {
      return this.jwks;
    }

    const jose = await this.getJoseModule();
    this.jwks = jose.createRemoteJWKSet(
      new URL(`${this.issuer}/.well-known/jwks.json`),
    );

    return this.jwks;
  }

  private mapPayloadToUser(payload: Record<string, unknown>): AuthenticatedUser {
    const sub = payload.sub;

    if (typeof sub !== 'string' || sub.length === 0) {
      throw new UnauthorizedException('Token is missing subject claim');
    }

    return {
      id: sub,
      email: this.asOptionalString(payload.email),
      role: this.asOptionalString(payload.role),
      aud: Array.isArray(payload.aud)
        ? payload.aud.filter((value): value is string => typeof value === 'string')
        : this.asOptionalString(payload.aud),
      appMetadata: this.asRecord(payload.app_metadata),
      userMetadata: this.asRecord(payload.user_metadata),
      claims: payload,
    };
  }

  private asOptionalString(value: unknown) {
    return typeof value === 'string' ? value : undefined;
  }

  private asRecord(value: unknown) {
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : undefined;
  }
}
