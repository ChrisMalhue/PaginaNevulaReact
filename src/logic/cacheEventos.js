const CLAVE = 'cacheEventos';

export function leerEventosCache() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    return Array.isArray(guardado) ? guardado : null;
  } catch {
    return null;
  }
}

export function guardarEventosCache(eventos) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(eventos));
  } catch {
    // sin espacio o modo privado: se ignora sin romper la carga
  }
}
