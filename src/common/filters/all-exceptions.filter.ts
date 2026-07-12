import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';

/**
 * Filtro global de excepciones. Toda respuesta de error tiene la misma forma:
 * `{ statusCode, error, message, path, timestamp }`.
 *
 * Traduce los errores conocidos de Prisma a códigos HTTP:
 * - P2002 (unique violation)      → 409 Conflict
 * - P2003 (FK violation)          → 409 Conflict
 * - P2025 (registro no existe)    → 404 Not Found
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, error, message } = this.resolve(exception);

    if (status >= 500) {
      this.logger.error(
        `${request.method} ${request.url} → ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      statusCode: status,
      error,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }

  private resolve(exception: unknown): {
    status: number;
    error: string;
    message: string | string[];
  } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === 'object' && body !== null && 'message' in body
          ? (body as { message: string | string[] }).message
          : exception.message;
      return { status, error: exception.name, message };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002': {
          const target = exception.meta?.target;
          const campos = Array.isArray(target)
            ? target.join(', ')
            : typeof target === 'string'
              ? target
              : 'campo';
          return {
            status: HttpStatus.CONFLICT,
            error: 'Conflict',
            message: `Ya existe un registro con ese valor único (${campos}).`,
          };
        }
        case 'P2003':
          return {
            status: HttpStatus.CONFLICT,
            error: 'Conflict',
            message: 'La operación viola una relación entre registros.',
          };
        case 'P2025':
          return {
            status: HttpStatus.NOT_FOUND,
            error: 'Not Found',
            message: 'El registro solicitado no existe.',
          };
      }
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        message: 'Consulta inválida a la base de datos.',
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Error interno del servidor.',
    };
  }
}
