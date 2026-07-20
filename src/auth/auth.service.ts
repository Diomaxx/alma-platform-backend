import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { TokenUser } from './types/authenticated-request.type';

type JoseModule = typeof import('jose');
type RemoteJwkSet = ReturnType<JoseModule['createRemoteJWKSet']>;

/**
 * Prefijo de los tokens de test E2E. Solo se aceptan si `E2E_TEST_AUTH=true`
 * (y nunca en producción). El payload va como base64url(JSON) tras el prefijo.
 */
const E2E_TOKEN_PREFIX = 'e2e.';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly supabaseUrl: string;
  private readonly issuer: string;
  private readonly audience?: string;
  private readonly e2eTestAuth: boolean;
  private joseModulePromise?: Promise<JoseModule>;
  private jwks?: RemoteJwkSet;

  constructor(private readonly configService: ConfigService) {
    this.supabaseUrl = this.configService.getOrThrow<string>('SUPABASE_URL');
    this.issuer = `${this.supabaseUrl}/auth/v1`;
    this.audience = this.configService.get<string>('SUPABASE_JWT_AUDIENCE');

    // Bypass de auth para E2E: doble gate (flag + prefijo de token) y jamás en prod.
    const flag =
      this.configService.get<string>('E2E_TEST_AUTH')?.toLowerCase() === 'true';
    const isProd =
      this.configService.get<string>('NODE_ENV') === 'production';
    this.e2eTestAuth = flag && !isProd;
    if (this.e2eTestAuth) {
      this.logger.warn(
        '⚠️  E2E_TEST_AUTH activo: se aceptan tokens de test "e2e.*" sin verificar contra Supabase. NO usar en producción.',
      );
    }
  }

  async verifyAccessToken(token: string): Promise<TokenUser> {
    if (this.e2eTestAuth && token.startsWith(E2E_TOKEN_PREFIX)) {
      return this.decodeE2eToken(token.slice(E2E_TOKEN_PREFIX.length));
    }

    try {
      const jose = await this.getJoseModule();
      const jwks = await this.getJwks();
      const options = this.audience
        ? { issuer: this.issuer, audience: this.audience }
        : { issuer: this.issuer };

      const { payload } = await jose.jwtVerify(token, jwks, options);
      return this.mapPayloadToUser(payload);
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired Supabase access token',
      );
    }
  }

  /** Decodifica un token de test `e2e.<base64url(JSON)>` → TokenUser. */
  private decodeE2eToken(encoded: string): TokenUser {
    try {
      const payload = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      ) as { id?: string; email?: string; userMetadata?: Record<string, unknown> };
      if (!payload.id) throw new Error('missing id');
      return {
        id: payload.id,
        email: payload.email,
        role: 'authenticated',
        aud: 'authenticated',
        appMetadata: {},
        userMetadata: payload.userMetadata ?? {},
        claims: payload,
      };
    } catch {
      throw new UnauthorizedException('Invalid E2E test token');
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

  private mapPayloadToUser(payload: Record<string, unknown>): TokenUser {
    const sub = payload.sub;

    if (typeof sub !== 'string' || sub.length === 0) {
      throw new UnauthorizedException('Token is missing subject claim');
    }

    return {
      id: sub,
      email: this.asOptionalString(payload.email),
      role: this.asOptionalString(payload.role),
      aud: Array.isArray(payload.aud)
        ? payload.aud.filter(
            (value): value is string => typeof value === 'string',
          )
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
