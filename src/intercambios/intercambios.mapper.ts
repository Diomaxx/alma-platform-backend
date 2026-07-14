import {
  accion_intercambio,
  estado_intercambio,
  rol_productor_intercambio,
  tipo_intercambio,
} from '@prisma/client';

/** Mapeos label del view-model ⇄ enums de Prisma para intercambios. */

export function tipoFromLabel(label: string): tipo_intercambio {
  return label === 'SERVICIOS' ? 'servicios' : 'raw_material';
}

export function tipoToLabel(
  tipo: tipo_intercambio,
): 'RAW_MATERIAL' | 'SERVICIOS' {
  return tipo === 'servicios' ? 'SERVICIOS' : 'RAW_MATERIAL';
}

export function estadoFromLabel(label?: string): estado_intercambio {
  return /temporada/i.test(label ?? '') ? 'en_temporada' : 'disponible';
}

export function estadoToLabel(estado: estado_intercambio): string {
  return estado === 'en_temporada' ? 'En Temporada' : 'Disponible';
}

export function accionFromLabel(label?: string): accion_intercambio {
  return /proponer|trato/i.test(label ?? '')
    ? 'proponer_trato'
    : 'enviar_consulta';
}

export function accionToLabel(accion: accion_intercambio): string {
  return accion === 'proponer_trato' ? 'Proponer Trato' : 'Enviar Consulta';
}

export function rolFromLabel(label?: string): rol_productor_intercambio | null {
  if (!label) return null;
  if (/socio|estrat/i.test(label)) return 'socio_estrategico';
  if (/vendedor/i.test(label)) return 'vendedor_verificado';
  return null;
}

export function rolToLabel(rol: rol_productor_intercambio | null): string {
  if (rol === 'socio_estrategico') return 'Socio estratégico';
  if (rol === 'vendedor_verificado') return 'Vendedor';
  return '';
}

/** "Bs. 350 - 420 / Lote" → { min:350, max:420, unidad:"Lote" }. */
export function parseRango(rango?: string): {
  precio_min: number | null;
  precio_max: number | null;
  unidad_precio: string | null;
} {
  if (!rango)
    return { precio_min: null, precio_max: null, unidad_precio: null };
  const partes = rango.split('/');
  const precios = partes[0] ?? '';
  const unidad = partes.slice(1).join('/').trim() || null;
  const nums = (precios.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n: string) =>
    Number.parseFloat(n.replace(',', '.')),
  );
  return {
    precio_min: nums[0] ?? null,
    precio_max: nums[1] ?? null,
    unidad_precio: unidad,
  };
}

/** Reconstruye el texto de rango desde columnas (inverso de parseRango). */
export function formatRango(
  precioMin: number | null,
  precioMax: number | null,
  unidad: string | null,
): string {
  if (precioMin === null && precioMax === null) return 'A convenir';
  const montos =
    precioMax !== null && precioMax !== precioMin
      ? `Bs. ${precioMin} - ${precioMax}`
      : `Bs. ${precioMin}`;
  return unidad ? `${montos} / ${unidad}` : montos;
}
