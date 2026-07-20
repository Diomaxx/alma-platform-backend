import {
  accionFromLabel,
  estadoFromLabel,
  formatRango,
  parseRango,
  rolFromLabel,
  tipoFromLabel,
} from './intercambios.mapper';

describe('intercambios.mapper', () => {
  describe('parseRango', () => {
    it('rango con min-max y unidad', () => {
      expect(parseRango('Bs. 350 - 420 / Lote')).toEqual({
        precio_min: 350,
        precio_max: 420,
        unidad_precio: 'Lote',
      });
    });

    it('precio único sin max', () => {
      expect(parseRango('Bs. 165 / kg')).toEqual({
        precio_min: 165,
        precio_max: null,
        unidad_precio: 'kg',
      });
    });

    it('decimales con coma o punto', () => {
      expect(parseRango('12,50 - 15.75 / kg')).toEqual({
        precio_min: 12.5,
        precio_max: 15.75,
        unidad_precio: 'kg',
      });
    });

    it('texto libre sin números → todo null', () => {
      expect(parseRango('A convenir')).toEqual({
        precio_min: null,
        precio_max: null,
        unidad_precio: null,
      });
    });

    it('undefined → todo null', () => {
      expect(parseRango(undefined)).toEqual({
        precio_min: null,
        precio_max: null,
        unidad_precio: null,
      });
    });
  });

  describe('formatRango (inverso aproximado)', () => {
    it('reconstruye min-max con unidad', () => {
      expect(formatRango(350, 420, 'Lote')).toBe('Bs. 350 - 420 / Lote');
    });

    it('un solo precio', () => {
      expect(formatRango(165, null, 'kg')).toBe('Bs. 165 / kg');
    });

    it('sin precios → "A convenir"', () => {
      expect(formatRango(null, null, null)).toBe('A convenir');
    });
  });

  describe('mapeos de labels → enums', () => {
    it('tipo', () => {
      expect(tipoFromLabel('SERVICIOS')).toBe('servicios');
      expect(tipoFromLabel('RAW_MATERIAL')).toBe('raw_material');
    });

    it('estado por keyword', () => {
      expect(estadoFromLabel('En Temporada')).toBe('en_temporada');
      expect(estadoFromLabel('Disponible')).toBe('disponible');
      expect(estadoFromLabel(undefined)).toBe('disponible');
    });

    it('acción por keyword', () => {
      expect(accionFromLabel('Proponer Trato')).toBe('proponer_trato');
      expect(accionFromLabel('Enviar Consulta')).toBe('enviar_consulta');
    });

    it('rol productor (null si no matchea)', () => {
      expect(rolFromLabel('Socio estratégico')).toBe('socio_estrategico');
      expect(rolFromLabel('Vendedor')).toBe('vendedor_verificado');
      expect(rolFromLabel('otro')).toBeNull();
      expect(rolFromLabel(undefined)).toBeNull();
    });
  });
});
