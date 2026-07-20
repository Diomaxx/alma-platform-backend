import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { TokenUser } from '../../src/auth/types/authenticated-request.type';

/**
 * Reemplazo de `AuthService` en los tests.
 *
 * El `AuthService` real verifica el JWT contra el JWKS remoto de Supabase
 * (RS256), imposible de firmar sin la clave privada. En tests lo overrideamos:
 * el "token" es simplemente `base64url(JSON.stringify(payload))` que arma
 * `auth.ts`. Se decodifica y se mapea a `TokenUser`, dejando que el resto del
 * flujo real corra (el guard sigue haciendo `usersService.syncFromToken`, que
 * crea/actualiza el row en la tabla `users` de la DB de test).
 */
@Injectable()
export class FakeAuthService {
  verifyAccessToken(token: string): Promise<TokenUser> {
    try {
      const payload = JSON.parse(
        Buffer.from(token, 'base64url').toString('utf8'),
      ) as {
        id: string;
        email?: string;
        userMetadata?: Record<string, unknown>;
      };

      if (!payload.id) {
        throw new Error('missing id');
      }

      return Promise.resolve({
        id: payload.id,
        email: payload.email,
        role: 'authenticated',
        aud: 'authenticated',
        appMetadata: {},
        userMetadata: payload.userMetadata ?? {},
        claims: payload,
      });
    } catch {
      throw new UnauthorizedException('Invalid test token');
    }
  }
}
