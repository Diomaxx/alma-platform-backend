import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Observable, map } from 'rxjs';

/**
 * Interceptor global de serialización.
 *
 * Los modelos Prisma usan `BigInt` para IDs y `Decimal` para precios, tipos que
 * `JSON.stringify` no sabe serializar. Este interceptor recorre la respuesta y:
 * - BigInt        → string  (los IDs viajan como "123"; el front los trata como opacos)
 * - Prisma.Decimal → number (precios/porcentajes)
 * - Date          → se deja tal cual (JSON.stringify la vuelve ISO 8601)
 */
@Injectable()
export class SerializeInterceptor implements NestInterceptor {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(map((data) => serialize(data)));
  }
}

function serialize(value: unknown): unknown {
  if (typeof value === 'bigint') {
    return value.toString();
  }

  if (value instanceof Prisma.Decimal) {
    return value.toNumber();
  }

  if (value instanceof Date || value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(serialize);
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [key, serialize(entry)]),
  );
}
