import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { User } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import type { TokenUser } from '../auth/types/authenticated-request.type';

/**
 * Sincroniza el usuario autenticado de Supabase con la tabla `users`.
 *
 * La tabla `users` es la fuente de verdad del rol y del perfil; el token solo
 * prueba identidad. En cada request autenticado se hace un upsert liviano
 * (crea el registro la primera vez, refresca el email si cambió).
 *
 * Bootstrap de admins: los emails listados en `ADMIN_EMAILS` (env, CSV) se
 * promueven a `admin` automáticamente al sincronizar. Después de eso el rol
 * vive en la DB y puede gestionarse desde ahí.
 */
@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  private readonly adminEmails: Set<string>;

  constructor(
    private readonly prisma: PrismaService,
    configService: ConfigService,
  ) {
    this.adminEmails = new Set(
      (configService.get<string>('ADMIN_EMAILS') ?? '')
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    );
  }

  async syncFromToken(authUser: TokenUser): Promise<User> {
    const email = authUser.email ?? `${authUser.id}@sin-email.local`;
    const nombre = this.extractNombre(authUser);

    const user = await this.prisma.user.upsert({
      where: { id: authUser.id },
      create: {
        id: authUser.id,
        email,
        nombre,
      },
      update: {
        email,
      },
    });

    if (this.isBootstrapAdmin(email) && user.role !== 'admin') {
      this.logger.log(`Promoviendo a admin (bootstrap): ${email}`);
      return this.prisma.user.update({
        where: { id: user.id },
        data: { role: 'admin' },
      });
    }

    return user;
  }

  findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        producer_profile: true,
        gastronomic_profile: true,
        contacto: true,
      },
    });
  }

  private isBootstrapAdmin(email: string): boolean {
    return this.adminEmails.has(email.toLowerCase());
  }

  private extractNombre(authUser: TokenUser): string | undefined {
    const metadata = authUser.userMetadata;
    const nombre = metadata?.full_name ?? metadata?.name;
    return typeof nombre === 'string' && nombre.length > 0 ? nombre : undefined;
  }
}
