import { NOMBRE_SITIO, DESCRIPCION_INICIO, REDES, SITE_URL } from '../config/seo';
import { formatearFecha } from './fechasEventos';
import { slugDj } from './djs';

// "/eventos" -> "https://dominio.cl/eventos". Sin dominio conocido devuelve '' (no se inventa una URL).
// Una URL que ya es completa (la imagen de un evento agregado por el admin) se deja tal cual.
export function urlAbsoluta(ruta = '/', base = SITE_URL) {
  if (/^https?:\/\//i.test(ruta)) return ruta;
  if (/^data:/i.test(ruta) || !base) return '';
  return `${base.replace(/\/+$/, '')}${ruta.startsWith('/') ? ruta : `/${ruta}`}`;
}

// "Título | Nevula"; sin título se usa el de la portada
export function armarTitulo(titulo, tituloInicio) {
  return titulo ? `${titulo} | ${NOMBRE_SITIO}` : tituloInicio;
}

// Google muestra ~155-160 caracteres: se corta en una palabra completa y se agrega "…"
export function recortarDescripcion(texto, maximo = 155) {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (limpio.length <= maximo) return limpio;
  const corte = limpio.slice(0, maximo - 1);
  const ultimoEspacio = corte.lastIndexOf(' ');
  return `${(ultimoEspacio > 0 ? corte.slice(0, ultimoEspacio) : corte).replace(/[,.;:\s]+$/, '')}…`;
}

// Datos estructurados de la portada: le dicen a Google cómo se llama el sitio y quién es Nevula
export function jsonLdInicio(base = SITE_URL) {
  const url = urlAbsoluta('/', base);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: NOMBRE_SITIO,
        inLanguage: 'es-CL',
        ...(url && { url }),
      },
      {
        '@type': 'MusicGroup',
        name: NOMBRE_SITIO,
        description: DESCRIPCION_INICIO,
        genre: 'Música electrónica',
        sameAs: [REDES.instagram, REDES.youtube],
        ...(url && { url }),
      },
    ],
  };
}

// Descripción de la página de un evento con los datos que tenga (fecha, horario, line-up, género)
export function descripcionEvento({ local, fecha, horaInicio, horaTermino, lineup = [], genero }) {
  const partes = [`Evento de Nevula en ${local}`];
  if (fecha) partes[0] += ` el ${formatearFecha(fecha)}`;
  if (horaInicio && horaTermino) partes[0] += `, de ${horaInicio} a ${horaTermino}`;
  partes[0] += '.';
  if (lineup.length > 0) partes.push(`Line-up: ${lineup.join(', ')}.`);
  if (genero) partes.push(`Género: ${genero}.`);
  return recortarDescripcion(partes.join(' '));
}

// Datos estructurados de la página de un DJ: quién es y en qué eventos (con fecha) se presentó
export function jsonLdDj(nombre, eventos = [], base = SITE_URL) {
  const url = urlAbsoluta(`/djs/${slugDj(nombre)}`, base);
  const presentaciones = eventos
    .filter((evento) => evento.fecha)
    .map((evento) => ({
      '@type': 'Event',
      name: `Evento de Nevula en ${evento.local}`,
      startDate: evento.fecha,
      location: { '@type': 'Place', name: evento.local },
      ...(urlAbsoluta(`/eventos/${evento.id}`, base) && { url: urlAbsoluta(`/eventos/${evento.id}`, base) }),
    }));
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: nombre,
    jobTitle: 'DJ',
    ...(url && { url }),
    ...(presentaciones.length > 0 && { performerIn: presentaciones }),
  };
}
