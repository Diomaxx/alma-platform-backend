/**
 * Meses en español ⇄ número (1-12). El front usa abreviaturas de 3 letras
 * ("Ene", "May") en los ciclos de publicación; aquí se convierten a los
 * enteros que exige `publicacion_ciclos` (con su CHECK 1-12).
 */

const ABBR = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

/** "Ene" | "ENE" | "ene" → 1 (null si no se reconoce). */
export function mesAbbrANumero(abbr: string): number | null {
  const i = ABBR.indexOf(abbr.trim().toLowerCase().slice(0, 3));
  return i === -1 ? null : i + 1;
}

/** 1 → "Ene" (capitalizado, como lo espera la UI). */
export function numeroAMesAbbr(mes: number): string {
  const abbr = ABBR[mes - 1] ?? '';
  return abbr ? abbr.charAt(0).toUpperCase() + abbr.slice(1) : '';
}
