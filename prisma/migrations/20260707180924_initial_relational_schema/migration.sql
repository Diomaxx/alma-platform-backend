-- CreateEnum
CREATE TYPE "tipo_contacto" AS ENUM ('productor', 'proveedor', 'tienda', 'asociacion', 'restaurante');

-- CreateEnum
CREATE TYPE "rol_usuario" AS ENUM ('user', 'admin');

-- CreateEnum
CREATE TYPE "estado_calendario" AS ENUM ('no_disponible', 'comienza', 'en_temporada', 'ultimos_dias');

-- CreateEnum
CREATE TYPE "estado_publicacion" AS ENUM ('pendiente', 'aprobado', 'rechazado');

-- CreateEnum
CREATE TYPE "tipo_intercambio" AS ENUM ('raw_material', 'servicios');

-- CreateEnum
CREATE TYPE "accion_intercambio" AS ENUM ('proponer_trato', 'enviar_consulta');

-- CreateEnum
CREATE TYPE "rol_productor_intercambio" AS ENUM ('vendedor_verificado', 'socio_estrategico');

-- CreateEnum
CREATE TYPE "categoria_receta" AS ENUM ('salada', 'dulce', 'coctel', 'base');

-- CreateEnum
CREATE TYPE "estado_intercambio" AS ENUM ('en_temporada', 'disponible');

-- CreateEnum
CREATE TYPE "estado_disponibilidad_producto" AS ENUM ('disponible', 'en_temporada', 'bajo_pedido', 'agotado', 'consultar');

-- CreateEnum
CREATE TYPE "accion_disponibilidad_producto" AS ENUM ('enviar_consulta', 'proponer_trato', 'ver_contacto');

-- CreateEnum
CREATE TYPE "categoria_actividad" AS ENUM ('productor', 'asociacion', 'tienda', 'proveedor', 'restaurante', 'sistema');

-- CreateTable
CREATE TABLE "categorias_producto" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categorias_producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_propuestas" (
    "id" BIGSERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "estado" "estado_publicacion" NOT NULL DEFAULT 'pendiente',
    "propuesta_por" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categorias_propuestas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usos_gastronomicos" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usos_gastronomicos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usos_perfil" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usos_perfil_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ubicaciones" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "provincia" TEXT,
    "departamento" TEXT NOT NULL DEFAULT 'Santa Cruz',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ubicaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_menu" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categorias_menu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contactos" (
    "id" BIGSERIAL NOT NULL,
    "tipo" "tipo_contacto" NOT NULL,
    "nombre" TEXT NOT NULL,
    "organizacion" TEXT,
    "email" TEXT,
    "telefono" TEXT,
    "direccion" TEXT,
    "ubicacion_id" INTEGER,
    "descripcion" TEXT,
    "verificado" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "contactos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "nombre" TEXT,
    "telefono" TEXT,
    "role" "rol_usuario" NOT NULL DEFAULT 'user',
    "contacto_id" BIGINT,
    "acepta_editorial" BOOLEAN NOT NULL DEFAULT false,
    "acepta_revision_publica" BOOLEAN NOT NULL DEFAULT false,
    "acepta_veracidad" BOOLEAN NOT NULL DEFAULT false,
    "compartir_contacto" BOOLEAN NOT NULL DEFAULT false,
    "contactar_fan" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "producer_profiles" (
    "user_id" TEXT NOT NULL,
    "actor_type" TEXT NOT NULL,
    "contact_name" TEXT NOT NULL,
    "community" TEXT,
    "message" TEXT,
    "selected_product_keys" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "truth_confirmed" BOOLEAN NOT NULL DEFAULT false,
    "fan_contact_authorized" BOOLEAN NOT NULL DEFAULT false,
    "public_review_authorized" BOOLEAN NOT NULL DEFAULT false,
    "editorial_authorized" BOOLEAN NOT NULL DEFAULT false,
    "share_contact_authorized" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "producer_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "gastronomic_profiles" (
    "user_id" TEXT NOT NULL,
    "actor_type" TEXT NOT NULL,
    "contact_name" TEXT NOT NULL,
    "restaurant_name" TEXT,
    "city" TEXT,
    "selected_product_keys" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cuisine_types" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "product_categories" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "communication_channels" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "alert_types" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gastronomic_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "productos" (
    "id" BIGSERIAL NOT NULL,
    "slug" TEXT,
    "nombre" TEXT NOT NULL,
    "nombre_cientifico" TEXT,
    "categoria_id" INTEGER,
    "descripcion" TEXT,
    "descripcion_esencia" TEXT,
    "imagen_url" TEXT,
    "temporada_resumen" TEXT,
    "mensaje_temporada" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "productos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "producto_calendario" (
    "producto_id" BIGINT NOT NULL,
    "mes" INTEGER NOT NULL,
    "estado" "estado_calendario" NOT NULL,

    CONSTRAINT "producto_calendario_pkey" PRIMARY KEY ("producto_id","mes")
);

-- CreateTable
CREATE TABLE "producto_propiedades" (
    "id" BIGSERIAL NOT NULL,
    "producto_id" BIGINT NOT NULL,
    "texto" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "producto_propiedades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "producto_usos_gastronomicos" (
    "producto_id" BIGINT NOT NULL,
    "uso_id" INTEGER NOT NULL,

    CONSTRAINT "producto_usos_gastronomicos_pkey" PRIMARY KEY ("producto_id","uso_id")
);

-- CreateTable
CREATE TABLE "contacto_productos" (
    "id" BIGSERIAL NOT NULL,
    "contacto_id" BIGINT NOT NULL,
    "producto_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "contacto_productos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contacto_producto_disponibilidades" (
    "id" BIGSERIAL NOT NULL,
    "contacto_producto_id" BIGINT NOT NULL,
    "estado" "estado_disponibilidad_producto" NOT NULL,
    "accion" "accion_disponibilidad_producto" NOT NULL,
    "detalle" TEXT,
    "mes_inicio" INTEGER,
    "mes_fin" INTEGER,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contacto_producto_disponibilidades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publicaciones" (
    "id" BIGSERIAL NOT NULL,
    "autor_contacto_id" BIGINT,
    "producto_id" BIGINT,
    "categoria_propuesta_id" BIGINT,
    "estado" "estado_publicacion" NOT NULL DEFAULT 'pendiente',
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "imagen_url" TEXT,
    "ubicacion_id" INTEGER,
    "fecha_publicacion" DATE,
    "revisado_por" TEXT,
    "fecha_revision" TIMESTAMP(6),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "publicaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publicacion_ciclos" (
    "id" BIGSERIAL NOT NULL,
    "publicacion_id" BIGINT NOT NULL,
    "mes_inicio" INTEGER NOT NULL,
    "mes_fin" INTEGER NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "publicacion_ciclos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intercambios" (
    "id" BIGSERIAL NOT NULL,
    "contacto_id" BIGINT NOT NULL,
    "creado_por_user_id" TEXT,
    "titulo" TEXT NOT NULL,
    "tipo" "tipo_intercambio" NOT NULL,
    "categoria_id" INTEGER,
    "busca" TEXT,
    "accion" "accion_intercambio" NOT NULL,
    "estado" "estado_intercambio" NOT NULL,
    "rol_productor" "rol_productor_intercambio",
    "precio_min" DECIMAL(10,2),
    "precio_max" DECIMAL(10,2),
    "unidad_precio" TEXT,
    "imagen_url" TEXT,
    "ubicacion_id" INTEGER,
    "raw_payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "intercambios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menus" (
    "id" BIGSERIAL NOT NULL,
    "restaurante_id" BIGINT NOT NULL,
    "chef_nombre" TEXT,
    "titulo" TEXT NOT NULL,
    "tagline" TEXT,
    "summary" TEXT,
    "narrative" TEXT,
    "cover_image" TEXT,
    "categoria_id" INTEGER,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "star_ingrediente_id" BIGINT,
    "star_image" TEXT,
    "quote" TEXT,
    "eyebrow" TEXT,
    "concepts" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "farm_to_table_pct" INTEGER,
    "traceability_note" TEXT,
    "ciclo_temporada" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "menus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_tags" (
    "menu_id" BIGINT NOT NULL,
    "tag_id" INTEGER NOT NULL,

    CONSTRAINT "menu_tags_pkey" PRIMARY KEY ("menu_id","tag_id")
);

-- CreateTable
CREATE TABLE "menu_courses" (
    "id" BIGSERIAL NOT NULL,
    "menu_id" BIGINT NOT NULL,
    "titulo" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "menu_courses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_platos" (
    "id" BIGSERIAL NOT NULL,
    "curso_id" BIGINT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "menu_platos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_creaciones_firma" (
    "id" BIGSERIAL NOT NULL,
    "menu_id" BIGINT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "origen" TEXT,
    "precio" DECIMAL(10,2),
    "imagen_url" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "menu_creaciones_firma_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recetas" (
    "id" BIGSERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "categoria" "categoria_receta" NOT NULL,
    "contexto" TEXT,
    "imagen_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "recetas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receta_autores" (
    "id" BIGSERIAL NOT NULL,
    "receta_id" BIGINT NOT NULL,
    "nombre" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "receta_autores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receta_secciones" (
    "id" BIGSERIAL NOT NULL,
    "receta_id" BIGINT NOT NULL,
    "nombre" TEXT,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "receta_secciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receta_ingredientes" (
    "id" BIGSERIAL NOT NULL,
    "seccion_id" BIGINT NOT NULL,
    "texto" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "receta_ingredientes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receta_pasos" (
    "id" BIGSERIAL NOT NULL,
    "seccion_id" BIGINT NOT NULL,
    "texto" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "receta_pasos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receta_insumos" (
    "receta_id" BIGINT NOT NULL,
    "producto_id" BIGINT NOT NULL,

    CONSTRAINT "receta_insumos_pkey" PRIMARY KEY ("receta_id","producto_id")
);

-- CreateTable
CREATE TABLE "suscripciones" (
    "id" BIGSERIAL NOT NULL,
    "user_id" TEXT NOT NULL,
    "producto_id" BIGINT,
    "categoria_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "suscripciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificaciones" (
    "id" BIGSERIAL NOT NULL,
    "user_id" TEXT NOT NULL,
    "suscripcion_id" BIGINT,
    "publicacion_id" BIGINT,
    "producto_id" BIGINT,
    "mensaje" TEXT NOT NULL,
    "leida" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notificaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "actividad" (
    "id" BIGSERIAL NOT NULL,
    "accion" TEXT NOT NULL,
    "categoria" "categoria_actividad" NOT NULL DEFAULT 'sistema',
    "autor_user_id" TEXT,
    "autor_nombre" TEXT,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT,
    "publicacion_id" BIGINT,
    "contacto_id" BIGINT,
    "producto_id" BIGINT,
    "fecha" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "actividad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_usos_perfil" (
    "user_id" TEXT NOT NULL,
    "uso_id" INTEGER NOT NULL,

    CONSTRAINT "user_usos_perfil_pkey" PRIMARY KEY ("user_id","uso_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categorias_producto_nombre_key" ON "categorias_producto"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "usos_gastronomicos_nombre_key" ON "usos_gastronomicos"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "tags_nombre_key" ON "tags"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "usos_perfil_nombre_key" ON "usos_perfil"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "ubicaciones_nombre_provincia_departamento_key" ON "ubicaciones"("nombre", "provincia", "departamento");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_menu_nombre_key" ON "categorias_menu"("nombre");

-- CreateIndex
CREATE INDEX "contactos_ubicacion_id_idx" ON "contactos"("ubicacion_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_contacto_id_key" ON "users"("contacto_id");

-- CreateIndex
CREATE INDEX "users_contacto_id_idx" ON "users"("contacto_id");

-- CreateIndex
CREATE UNIQUE INDEX "productos_slug_key" ON "productos"("slug");

-- CreateIndex
CREATE INDEX "productos_categoria_id_idx" ON "productos"("categoria_id");

-- CreateIndex
CREATE INDEX "producto_calendario_mes_idx" ON "producto_calendario"("mes");

-- CreateIndex
CREATE INDEX "producto_propiedades_producto_id_idx" ON "producto_propiedades"("producto_id");

-- CreateIndex
CREATE INDEX "contacto_productos_producto_id_idx" ON "contacto_productos"("producto_id");

-- CreateIndex
CREATE UNIQUE INDEX "contacto_productos_contacto_id_producto_id_key" ON "contacto_productos"("contacto_id", "producto_id");

-- CreateIndex
CREATE INDEX "contacto_producto_disponibilidades_contacto_producto_id_idx" ON "contacto_producto_disponibilidades"("contacto_producto_id");

-- CreateIndex
CREATE INDEX "publicaciones_autor_contacto_id_idx" ON "publicaciones"("autor_contacto_id");

-- CreateIndex
CREATE INDEX "publicaciones_producto_id_idx" ON "publicaciones"("producto_id");

-- CreateIndex
CREATE INDEX "publicaciones_categoria_propuesta_id_idx" ON "publicaciones"("categoria_propuesta_id");

-- CreateIndex
CREATE INDEX "publicaciones_ubicacion_id_idx" ON "publicaciones"("ubicacion_id");

-- CreateIndex
CREATE INDEX "publicaciones_revisado_por_idx" ON "publicaciones"("revisado_por");

-- CreateIndex
CREATE INDEX "publicacion_ciclos_publicacion_id_idx" ON "publicacion_ciclos"("publicacion_id");

-- CreateIndex
CREATE INDEX "intercambios_contacto_id_idx" ON "intercambios"("contacto_id");

-- CreateIndex
CREATE INDEX "intercambios_creado_por_user_id_idx" ON "intercambios"("creado_por_user_id");

-- CreateIndex
CREATE INDEX "intercambios_categoria_id_idx" ON "intercambios"("categoria_id");

-- CreateIndex
CREATE INDEX "intercambios_ubicacion_id_idx" ON "intercambios"("ubicacion_id");

-- CreateIndex
CREATE INDEX "menus_restaurante_id_idx" ON "menus"("restaurante_id");

-- CreateIndex
CREATE INDEX "menus_categoria_id_idx" ON "menus"("categoria_id");

-- CreateIndex
CREATE INDEX "menus_star_ingrediente_id_idx" ON "menus"("star_ingrediente_id");

-- CreateIndex
CREATE INDEX "menu_courses_menu_id_idx" ON "menu_courses"("menu_id");

-- CreateIndex
CREATE INDEX "menu_platos_curso_id_idx" ON "menu_platos"("curso_id");

-- CreateIndex
CREATE INDEX "menu_creaciones_firma_menu_id_idx" ON "menu_creaciones_firma"("menu_id");

-- CreateIndex
CREATE INDEX "receta_autores_receta_id_idx" ON "receta_autores"("receta_id");

-- CreateIndex
CREATE INDEX "receta_secciones_receta_id_idx" ON "receta_secciones"("receta_id");

-- CreateIndex
CREATE INDEX "receta_ingredientes_seccion_id_idx" ON "receta_ingredientes"("seccion_id");

-- CreateIndex
CREATE INDEX "receta_pasos_seccion_id_idx" ON "receta_pasos"("seccion_id");

-- CreateIndex
CREATE INDEX "suscripciones_user_id_idx" ON "suscripciones"("user_id");

-- CreateIndex
CREATE INDEX "suscripciones_producto_id_idx" ON "suscripciones"("producto_id");

-- CreateIndex
CREATE INDEX "suscripciones_categoria_id_idx" ON "suscripciones"("categoria_id");

-- CreateIndex
CREATE INDEX "notificaciones_user_id_idx" ON "notificaciones"("user_id");

-- CreateIndex
CREATE INDEX "notificaciones_suscripcion_id_idx" ON "notificaciones"("suscripcion_id");

-- CreateIndex
CREATE INDEX "notificaciones_publicacion_id_idx" ON "notificaciones"("publicacion_id");

-- CreateIndex
CREATE INDEX "notificaciones_producto_id_idx" ON "notificaciones"("producto_id");

-- CreateIndex
CREATE INDEX "actividad_autor_user_id_idx" ON "actividad"("autor_user_id");

-- CreateIndex
CREATE INDEX "actividad_publicacion_id_idx" ON "actividad"("publicacion_id");

-- CreateIndex
CREATE INDEX "actividad_contacto_id_idx" ON "actividad"("contacto_id");

-- CreateIndex
CREATE INDEX "actividad_producto_id_idx" ON "actividad"("producto_id");

-- CreateIndex
CREATE INDEX "actividad_fecha_idx" ON "actividad"("fecha");

-- AddForeignKey
ALTER TABLE "categorias_propuestas" ADD CONSTRAINT "categorias_propuestas_propuesta_por_fkey" FOREIGN KEY ("propuesta_por") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contactos" ADD CONSTRAINT "contactos_ubicacion_id_fkey" FOREIGN KEY ("ubicacion_id") REFERENCES "ubicaciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_contacto_id_fkey" FOREIGN KEY ("contacto_id") REFERENCES "contactos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "producer_profiles" ADD CONSTRAINT "producer_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gastronomic_profiles" ADD CONSTRAINT "gastronomic_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "productos" ADD CONSTRAINT "productos_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias_producto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "producto_calendario" ADD CONSTRAINT "producto_calendario_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "producto_propiedades" ADD CONSTRAINT "producto_propiedades_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "producto_usos_gastronomicos" ADD CONSTRAINT "producto_usos_gastronomicos_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "producto_usos_gastronomicos" ADD CONSTRAINT "producto_usos_gastronomicos_uso_id_fkey" FOREIGN KEY ("uso_id") REFERENCES "usos_gastronomicos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacto_productos" ADD CONSTRAINT "contacto_productos_contacto_id_fkey" FOREIGN KEY ("contacto_id") REFERENCES "contactos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacto_productos" ADD CONSTRAINT "contacto_productos_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacto_producto_disponibilidades" ADD CONSTRAINT "contacto_producto_disponibilidades_contacto_producto_id_fkey" FOREIGN KEY ("contacto_producto_id") REFERENCES "contacto_productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_autor_contacto_id_fkey" FOREIGN KEY ("autor_contacto_id") REFERENCES "contactos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_categoria_propuesta_id_fkey" FOREIGN KEY ("categoria_propuesta_id") REFERENCES "categorias_propuestas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_ubicacion_id_fkey" FOREIGN KEY ("ubicacion_id") REFERENCES "ubicaciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_revisado_por_fkey" FOREIGN KEY ("revisado_por") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publicacion_ciclos" ADD CONSTRAINT "publicacion_ciclos_publicacion_id_fkey" FOREIGN KEY ("publicacion_id") REFERENCES "publicaciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intercambios" ADD CONSTRAINT "intercambios_contacto_id_fkey" FOREIGN KEY ("contacto_id") REFERENCES "contactos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intercambios" ADD CONSTRAINT "intercambios_creado_por_user_id_fkey" FOREIGN KEY ("creado_por_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intercambios" ADD CONSTRAINT "intercambios_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias_producto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "intercambios" ADD CONSTRAINT "intercambios_ubicacion_id_fkey" FOREIGN KEY ("ubicacion_id") REFERENCES "ubicaciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menus" ADD CONSTRAINT "menus_restaurante_id_fkey" FOREIGN KEY ("restaurante_id") REFERENCES "contactos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menus" ADD CONSTRAINT "menus_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias_menu"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menus" ADD CONSTRAINT "menus_star_ingrediente_id_fkey" FOREIGN KEY ("star_ingrediente_id") REFERENCES "productos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_tags" ADD CONSTRAINT "menu_tags_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "menus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_tags" ADD CONSTRAINT "menu_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_courses" ADD CONSTRAINT "menu_courses_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "menus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_platos" ADD CONSTRAINT "menu_platos_curso_id_fkey" FOREIGN KEY ("curso_id") REFERENCES "menu_courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_creaciones_firma" ADD CONSTRAINT "menu_creaciones_firma_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "menus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receta_autores" ADD CONSTRAINT "receta_autores_receta_id_fkey" FOREIGN KEY ("receta_id") REFERENCES "recetas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receta_secciones" ADD CONSTRAINT "receta_secciones_receta_id_fkey" FOREIGN KEY ("receta_id") REFERENCES "recetas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receta_ingredientes" ADD CONSTRAINT "receta_ingredientes_seccion_id_fkey" FOREIGN KEY ("seccion_id") REFERENCES "receta_secciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receta_pasos" ADD CONSTRAINT "receta_pasos_seccion_id_fkey" FOREIGN KEY ("seccion_id") REFERENCES "receta_secciones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receta_insumos" ADD CONSTRAINT "receta_insumos_receta_id_fkey" FOREIGN KEY ("receta_id") REFERENCES "recetas"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receta_insumos" ADD CONSTRAINT "receta_insumos_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suscripciones" ADD CONSTRAINT "suscripciones_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias_producto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_suscripcion_id_fkey" FOREIGN KEY ("suscripcion_id") REFERENCES "suscripciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_publicacion_id_fkey" FOREIGN KEY ("publicacion_id") REFERENCES "publicaciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad" ADD CONSTRAINT "actividad_autor_user_id_fkey" FOREIGN KEY ("autor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad" ADD CONSTRAINT "actividad_publicacion_id_fkey" FOREIGN KEY ("publicacion_id") REFERENCES "publicaciones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad" ADD CONSTRAINT "actividad_contacto_id_fkey" FOREIGN KEY ("contacto_id") REFERENCES "contactos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "actividad" ADD CONSTRAINT "actividad_producto_id_fkey" FOREIGN KEY ("producto_id") REFERENCES "productos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_usos_perfil" ADD CONSTRAINT "user_usos_perfil_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_usos_perfil" ADD CONSTRAINT "user_usos_perfil_uso_id_fkey" FOREIGN KEY ("uso_id") REFERENCES "usos_perfil"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CheckConstraint: meses válidos en calendario de producto
ALTER TABLE "producto_calendario"
ADD CONSTRAINT "chk_producto_calendario_mes"
CHECK ("mes" BETWEEN 1 AND 12);

-- CheckConstraint: meses válidos en ciclos de publicación
ALTER TABLE "publicacion_ciclos"
ADD CONSTRAINT "chk_publicacion_ciclos_meses"
CHECK (
  "mes_inicio" BETWEEN 1 AND 12
  AND "mes_fin" BETWEEN 1 AND 12
);

-- CheckConstraint: meses válidos en disponibilidades
ALTER TABLE "contacto_producto_disponibilidades"
ADD CONSTRAINT "chk_contacto_producto_disponibilidades_meses"
CHECK (
  ("mes_inicio" IS NULL OR "mes_inicio" BETWEEN 1 AND 12)
  AND
  ("mes_fin" IS NULL OR "mes_fin" BETWEEN 1 AND 12)
);

-- CheckConstraint: porcentaje válido en menús
ALTER TABLE "menus"
ADD CONSTRAINT "chk_menus_farm_to_table_pct"
CHECK (
  "farm_to_table_pct" IS NULL
  OR "farm_to_table_pct" BETWEEN 0 AND 100
);

-- CheckConstraint: precios válidos en intercambios
ALTER TABLE "intercambios"
ADD CONSTRAINT "chk_intercambios_precios"
CHECK (
  ("precio_min" IS NULL OR "precio_min" >= 0)
  AND
  ("precio_max" IS NULL OR "precio_max" >= 0)
  AND
  (
    "precio_min" IS NULL
    OR "precio_max" IS NULL
    OR "precio_max" >= "precio_min"
  )
);

-- CheckConstraint: precio válido en creaciones de firma
ALTER TABLE "menu_creaciones_firma"
ADD CONSTRAINT "chk_menu_creaciones_firma_precio"
CHECK (
  "precio" IS NULL
  OR "precio" >= 0
);

-- CheckConstraint: publicación asociada al menos a producto o categoría propuesta
ALTER TABLE "publicaciones"
ADD CONSTRAINT "chk_publicaciones_producto_o_categoria"
CHECK (
  "producto_id" IS NOT NULL
  OR "categoria_propuesta_id" IS NOT NULL
);

-- CheckConstraint: suscripción con producto o categoría, pero nunca ambos
ALTER TABLE "suscripciones"
ADD CONSTRAINT "chk_suscripciones_producto_xor_categoria"
CHECK (
  (
    "producto_id" IS NOT NULL
    AND "categoria_id" IS NULL
  )
  OR
  (
    "producto_id" IS NULL
    AND "categoria_id" IS NOT NULL
  )
);

-- CreateIndex: evitar suscripciones duplicadas por producto
CREATE UNIQUE INDEX "ux_suscripciones_user_producto"
ON "suscripciones" ("user_id", "producto_id")
WHERE "producto_id" IS NOT NULL;

-- CreateIndex: evitar suscripciones duplicadas por categoría
CREATE UNIQUE INDEX "ux_suscripciones_user_categoria"
ON "suscripciones" ("user_id", "categoria_id")
WHERE "categoria_id" IS NOT NULL;

-- CreateIndex: evitar categorías propuestas duplicadas por mayúsculas o espacios
CREATE UNIQUE INDEX "ux_categorias_propuestas_nombre_normalizado"
ON "categorias_propuestas" (lower(trim("nombre")));
