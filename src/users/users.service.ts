import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { User, tipo_contacto } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { RegisterDto } from '../auth/dto/register.dto';
import type { TokenUser } from '../auth/types/authenticated-request.type';
import { UpdateMeDto } from './dto/update-me.dto';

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
        contacto: { include: { ubicacion: true } },
        usos_perfil: { include: { uso: true } },
      },
    });
  }

  /**
   * Registro de perfil desde los wizards del front (Fase 1).
   *
   * El usuario ya existe en Supabase Auth (signUp previo) y en `users`
   * (sync del guard). Los match-or-create de catálogo (ubicación, usos) se
   * resuelven ANTES de la transacción: son idempotentes y así la transacción
   * queda corta — sobre el pooler de Supabase (pgBouncer + latencia) las
   * transacciones largas expiran ("Transaction not found").
   *
   * Dentro de la transacción: contacto + users + perfil + vínculos de usos.
   * Idempotente: reenviar el formulario actualiza en vez de duplicar.
   */
  async registerProfile(userId: string, email: string, dto: RegisterDto) {
    const flags = dto.autorizaciones ?? {};
    const compartir = dto.compartirContacto ?? flags.shareContact ?? false;

    const ubicacionId = dto.ubicacion
      ? await this.resolveUbicacion(dto.ubicacion)
      : null;
    const usoIds = dto.usos?.length ? await this.resolveUsos(dto.usos) : [];

    await this.prisma.$transaction(
      async (tx) => {
        const tipoContacto: tipo_contacto =
          dto.perfil === 'productor' ? 'productor' : 'restaurante';

        const contactoData = {
          tipo: tipoContacto,
          nombre: dto.nombre,
          organizacion: dto.organizacion ?? null,
          email,
          telefono: dto.telefono ?? null,
          ubicacion_id: ubicacionId,
          descripcion: dto.mensaje ?? null,
        };

        const existing = await tx.user.findUniqueOrThrow({
          where: { id: userId },
          select: { contacto_id: true },
        });

        const contacto = existing.contacto_id
          ? await tx.contacto.update({
              where: { id: existing.contacto_id },
              data: contactoData,
            })
          : await tx.contacto.create({ data: contactoData });

        await tx.user.update({
          where: { id: userId },
          data: {
            nombre: dto.contactName,
            telefono: dto.telefono ?? null,
            contacto_id: contacto.id,
            acepta_veracidad: flags.truth ?? false,
            contactar_fan: flags.contactFan ?? false,
            acepta_revision_publica: flags.publicReview ?? false,
            acepta_editorial: flags.editorial ?? false,
            compartir_contacto: compartir,
          },
        });

        if (dto.perfil === 'productor') {
          const profileData = {
            actor_type: dto.actorType,
            contact_name: dto.contactName,
            community: dto.comunidad ?? null,
            message: dto.mensaje ?? null,
            selected_product_keys: dto.productos ?? [],
            truth_confirmed: flags.truth ?? false,
            fan_contact_authorized: flags.contactFan ?? false,
            public_review_authorized: flags.publicReview ?? false,
            editorial_authorized: flags.editorial ?? false,
            share_contact_authorized: compartir,
          };
          await tx.producerProfile.upsert({
            where: { user_id: userId },
            create: { user_id: userId, ...profileData },
            update: profileData,
          });
        } else {
          const profileData = {
            actor_type: dto.actorType,
            contact_name: dto.contactName,
            restaurant_name: dto.organizacion ?? null,
            city: dto.ubicacion ?? null,
            selected_product_keys: dto.productos ?? [],
            cuisine_types: dto.cocina ?? [],
            product_categories: dto.categorias ?? [],
            communication_channels: dto.comunicacion ?? [],
            alert_types: dto.alertas ?? [],
          };
          await tx.gastronomicProfile.upsert({
            where: { user_id: userId },
            create: { user_id: userId, ...profileData },
            update: profileData,
          });
        }

        if (usoIds.length) {
          await tx.userUsoPerfil.createMany({
            data: usoIds.map((usoId) => ({ user_id: userId, uso_id: usoId })),
            skipDuplicates: true,
          });
        }
      },
      // Pooler de Supabase: dar margen a la latencia de red.
      { maxWait: 10_000, timeout: 20_000 },
    );

    return this.findById(userId);
  }

  updateMe(userId: string, dto: UpdateMeDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.nombre !== undefined && { nombre: dto.nombre }),
        ...(dto.telefono !== undefined && { telefono: dto.telefono }),
        ...(dto.aceptaEditorial !== undefined && {
          acepta_editorial: dto.aceptaEditorial,
        }),
        ...(dto.aceptaRevisionPublica !== undefined && {
          acepta_revision_publica: dto.aceptaRevisionPublica,
        }),
        ...(dto.aceptaVeracidad !== undefined && {
          acepta_veracidad: dto.aceptaVeracidad,
        }),
        ...(dto.compartirContacto !== undefined && {
          compartir_contacto: dto.compartirContacto,
        }),
        ...(dto.contactarFan !== undefined && {
          contactar_fan: dto.contactarFan,
        }),
      },
    });
  }

  /**
   * Match-or-create de ubicación por nombre (departamento default del schema).
   * Fuera de transacción: operación idempotente sobre catálogo.
   */
  private async resolveUbicacion(nombre: string): Promise<number> {
    const limpio = nombre.trim();
    const existente = await this.prisma.ubicacion.findFirst({
      where: { nombre: { equals: limpio, mode: 'insensitive' } },
    });
    if (existente) {
      return existente.id;
    }
    const creada = await this.prisma.ubicacion.create({
      data: { nombre: limpio },
    });
    return creada.id;
  }

  /**
   * Match-or-create de usos de perfil por nombre → ids.
   * Fuera de transacción: operación idempotente sobre catálogo.
   */
  private async resolveUsos(usos: string[]): Promise<number[]> {
    const ids: number[] = [];
    for (const nombreUso of usos) {
      const limpio = nombreUso.trim();
      if (!limpio) continue;
      const uso =
        (await this.prisma.usoPerfil.findFirst({
          where: { nombre: { equals: limpio, mode: 'insensitive' } },
        })) ??
        (await this.prisma.usoPerfil.create({ data: { nombre: limpio } }));
      ids.push(uso.id);
    }
    return ids;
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
