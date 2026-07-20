import { slugify } from './slugify';

describe('slugify', () => {
  it('pasa a minúsculas y une con guiones', () => {
    expect(slugify('Almendra Chiquitana')).toBe('almendra-chiquitana');
  });

  it('quita acentos (NFD)', () => {
    expect(slugify('Maíz Blandón')).toBe('maiz-blandon');
    expect(slugify('Ñoquis con Ají')).toBe('noquis-con-aji');
  });

  it('descarta símbolos y colapsa espacios/guiones', () => {
    expect(slugify('  Café  &  Cacao!! ')).toBe('cafe-cacao');
    expect(slugify('Tomate--Cherry')).toBe('tomate-cherry');
  });

  it('recorta guiones de los extremos', () => {
    expect(slugify('-Rábano-')).toBe('rabano');
  });

  it('string sin caracteres válidos → vacío', () => {
    expect(slugify('¡!!')).toBe('');
  });
});
