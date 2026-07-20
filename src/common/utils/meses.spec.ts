import { mesAbbrANumero, numeroAMesAbbr } from './meses';

describe('meses', () => {
  describe('mesAbbrANumero', () => {
    it('reconoce abreviaturas sin importar mayúsculas', () => {
      expect(mesAbbrANumero('Ene')).toBe(1);
      expect(mesAbbrANumero('DIC')).toBe(12);
      expect(mesAbbrANumero('may')).toBe(5);
    });

    it('tolera espacios y nombres largos (usa las 3 primeras letras)', () => {
      expect(mesAbbrANumero('  septiembre ')).toBe(9);
    });

    it('devuelve null si no reconoce', () => {
      expect(mesAbbrANumero('xyz')).toBeNull();
      expect(mesAbbrANumero('')).toBeNull();
    });
  });

  describe('numeroAMesAbbr', () => {
    it('convierte número a abreviatura capitalizada', () => {
      expect(numeroAMesAbbr(1)).toBe('Ene');
      expect(numeroAMesAbbr(12)).toBe('Dic');
    });

    it('fuera de rango → vacío', () => {
      expect(numeroAMesAbbr(0)).toBe('');
      expect(numeroAMesAbbr(13)).toBe('');
    });

    it('es inverso de mesAbbrANumero', () => {
      for (let m = 1; m <= 12; m++) {
        expect(mesAbbrANumero(numeroAMesAbbr(m))).toBe(m);
      }
    });
  });
});
