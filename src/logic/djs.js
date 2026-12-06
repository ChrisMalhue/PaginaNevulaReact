// Utilidades para la página de cada DJ. Los DJs no tienen página propia en el back:
// se deducen de los line-ups de los eventos que el front ya cargó (los nombres son únicos en el back).

// "Florencia!" -> "florencia", "Derek Solari" -> "derek-solari": se usa en la URL (/djs/derek-solari)
export function slugDj(nombre = '') {
  return String(nombre)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ruta de la página del DJ; vacía si el nombre no deja un slug válido (entonces no se enlaza)
export function rutaDj(nombre) {
  const slug = slugDj(nombre);
  return slug ? `/djs/${slug}` : '';
}

// Busca al DJ por su slug y devuelve su nombre original y los eventos donde toca (el más reciente primero).
// Devuelve null si ningún line-up lo incluye.
export function buscarDj(eventos, slug) {
  let nombre = null;
  const suyos = [];
  eventos.forEach((evento) => {
    const encontrado = (evento.lineup || []).find((dj) => slugDj(dj) === slug);
    if (encontrado) {
      nombre ??= encontrado.trim();
      suyos.push(evento);
    }
  });
  if (!nombre) return null;
  suyos.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  return { nombre, eventos: suyos };
}
