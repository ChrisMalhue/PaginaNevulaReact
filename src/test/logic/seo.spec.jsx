import {
  urlAbsoluta,
  armarTitulo,
  recortarDescripcion,
  jsonLdInicio,
  descripcionEvento,
} from '../../logic/seo';
import { REDES } from '../../config/seo';

describe('seo (logic)', () => {
  describe('urlAbsoluta', () => {
    it('une el dominio con la ruta, con o sin "/" sobrante', () => {
      expect(urlAbsoluta('/eventos', 'https://nevula.cl')).toBe('https://nevula.cl/eventos');
      expect(urlAbsoluta('/eventos', 'https://nevula.cl/')).toBe('https://nevula.cl/eventos');
      expect(urlAbsoluta('eventos', 'https://nevula.cl')).toBe('https://nevula.cl/eventos');
      expect(urlAbsoluta('/', 'https://nevula.cl')).toBe('https://nevula.cl/');
    });

    it('sin dominio conocido devuelve vacío en vez de inventar una URL', () => {
      expect(urlAbsoluta('/eventos', '')).toBe('');
    });

    it('deja intacta una URL completa (imagen de un evento agregado por el admin) y descarta data URIs', () => {
      expect(urlAbsoluta('https://img.test/a.jpg', 'https://nevula.cl')).toBe('https://img.test/a.jpg');
      expect(urlAbsoluta('https://img.test/a.jpg', '')).toBe('https://img.test/a.jpg');
      expect(urlAbsoluta('data:image/png;base64,AAAA', 'https://nevula.cl')).toBe('');
    });
  });

  describe('armarTitulo', () => {
    it('agrega el nombre del sitio, y sin título usa el de la portada', () => {
      expect(armarTitulo('Eventos y fiestas', 'Portada')).toBe('Eventos y fiestas | Nevula');
      expect(armarTitulo(undefined, 'Portada')).toBe('Portada');
      expect(armarTitulo('', 'Portada')).toBe('Portada');
    });
  });

  describe('recortarDescripcion', () => {
    it('no toca un texto corto y normaliza los espacios', () => {
      expect(recortarDescripcion('  Hola   mundo ')).toBe('Hola mundo');
    });

    it('recorta un texto largo en una palabra completa y no pasa del máximo', () => {
      const largo = 'palabra '.repeat(40);
      const resultado = recortarDescripcion(largo, 50);
      expect(resultado.length).toBeLessThanOrEqual(50);
      expect(resultado.endsWith('…')).toBe(true);
      expect(resultado.slice(0, -1).endsWith('palabra')).toBe(true);
    });
  });

  describe('jsonLdInicio', () => {
    it('describe el sitio y al grupo con sus redes, y agrega la url si se conoce', () => {
      const datos = jsonLdInicio('https://nevula.cl');
      expect(datos['@context']).toBe('https://schema.org');
      const [sitio, grupo] = datos['@graph'];
      expect(sitio['@type']).toBe('WebSite');
      expect(sitio.name).toBe('Nevula');
      expect(sitio.url).toBe('https://nevula.cl/');
      expect(grupo['@type']).toBe('MusicGroup');
      expect(grupo.sameAs).toEqual([REDES.instagram, REDES.youtube]);
    });

    it('sin dominio conocido no incluye la propiedad url', () => {
      const [sitio, grupo] = jsonLdInicio('')['@graph'];
      expect('url' in sitio).toBe(false);
      expect('url' in grupo).toBe(false);
    });
  });

  describe('descripcionEvento', () => {
    it('usa los datos que tenga el evento', () => {
      const texto = descripcionEvento({
        local: 'Club Test',
        fecha: '2099-12-31',
        horaInicio: '22:00',
        horaTermino: '04:00',
        lineup: ['DJ Uno', 'DJ Dos'],
        genero: 'Techno',
      });
      expect(texto).toBe('Evento de Nevula en Club Test el 31/12/2099, de 22:00 a 04:00. Line-up: DJ Uno, DJ Dos. Género: Techno.');
    });

    it('con un evento mínimo solo menciona el local', () => {
      expect(descripcionEvento({ local: 'Club Test' })).toBe('Evento de Nevula en Club Test.');
    });

    it('un line-up muy largo se recorta para no pasar de 155 caracteres', () => {
      const lineup = Array.from({ length: 40 }, (_, i) => `Artista ${i}`);
      const texto = descripcionEvento({ local: 'Club Test', lineup });
      expect(texto.length).toBeLessThanOrEqual(155);
      expect(texto.endsWith('…')).toBe(true);
    });
  });
});
