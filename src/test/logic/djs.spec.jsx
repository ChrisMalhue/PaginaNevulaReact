import { slugDj, rutaDj, buscarDj } from '../../logic/djs';
import { jsonLdDj } from '../../logic/seo';

const eventos = [
  { id: 1, local: 'Club A', fecha: '2025-06-21', lineup: ['Ruilove', 'Derek Solari', 'Florencia!'] },
  { id: 2, local: 'Club B', fecha: '2026-09-12', lineup: ['derek solari', 'Ghost'] },
  { id: 3, local: 'Club C', lineup: ['Ghost'] },
  { id: 4, local: 'Club D', fecha: '2026-01-01' },
];

describe('slugDj / rutaDj', () => {
  it('convierte el nombre en un slug sin tildes ni símbolos', () => {
    expect(slugDj('Derek Solari')).toBe('derek-solari');
    expect(slugDj('Florencia!')).toBe('florencia');
    expect(slugDj('  Ñandú  Beats ')).toBe('nandu-beats');
    expect(slugDj('3NJV')).toBe('3njv');
  });
  it('rutaDj devuelve la ruta o vacío si no hay slug válido', () => {
    expect(rutaDj('Derek Solari')).toBe('/djs/derek-solari');
    expect(rutaDj('!!!')).toBe('');
  });
});

describe('buscarDj', () => {
  it('junta sus eventos (el más reciente primero) e ignora mayúsculas', () => {
    const dj = buscarDj(eventos, 'derek-solari');
    expect(dj.nombre).toBe('Derek Solari');
    expect(dj.eventos.map((e) => e.id)).toEqual([2, 1]);
  });
  it('los eventos sin fecha quedan al final', () => {
    expect(buscarDj(eventos, 'ghost').eventos.map((e) => e.id)).toEqual([2, 3]);
  });
  it('un DJ que no está en ningún line-up devuelve null', () => {
    expect(buscarDj(eventos, 'nadie')).toBeNull();
  });
});

describe('jsonLdDj', () => {
  it('describe a la persona y sus presentaciones con fecha', () => {
    const datos = jsonLdDj('Derek Solari', eventos.slice(0, 2), 'https://nevula.cl');
    expect(datos['@type']).toBe('Person');
    expect(datos.url).toBe('https://nevula.cl/djs/derek-solari');
    expect(datos.performerIn.length).toBe(2);
    expect(datos.performerIn[0].url).toBe('https://nevula.cl/eventos/1');
  });
  it('sin dominio no inventa URLs y sin fechas no agrega presentaciones', () => {
    const datos = jsonLdDj('Ghost', [eventos[2]], '');
    expect(datos.url).toBeUndefined();
    expect(datos.performerIn).toBeUndefined();
  });
});
