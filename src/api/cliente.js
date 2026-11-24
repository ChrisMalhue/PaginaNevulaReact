/* global __API_URL__ */
// Cliente HTTP único del front. Todas las llamadas al back pasan por aquí,
// así cuando llegue el JWT solo hay que agregar el header en UN lugar (ver obtenerToken).

// misma idea que __SITE_URL__ (ver vite.config.js): en Karma no existe, por eso el typeof
export const API_URL = typeof __API_URL__ !== 'undefined' ? __API_URL__ : 'http://localhost:8080';

// TODO (JWT): cuando exista el login real, devolver aquí el token guardado
function obtenerToken() {
  return null;
}

export class ErrorApi extends Error {
  constructor(mensaje, estado, detalle) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.estado = estado; // código HTTP (0 = no hubo conexión)
    this.detalle = detalle; // cuerpo de error del back, si lo hay
  }
}

export async function peticion(ruta, { metodo = 'GET', cuerpo, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (cuerpo !== undefined) headers['Content-Type'] = 'application/json';
  const token = obtenerToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method: metodo,
      headers,
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ErrorApi('No se pudo conectar con el servidor', 0);
  }

  if (respuesta.status === 204) return null;
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    throw new ErrorApi(datos?.mensaje || datos?.message || `Error ${respuesta.status}`, respuesta.status, datos);
  }
  return datos;
}

// El back responde en formato HATEOAS: { _embedded: { eventos: [...] } }.
// Si la lista está vacía, Spring omite _embedded: por eso se devuelve [] en ese caso.
export function extraerLista(datos, nombre) {
  return datos?._embedded?.[nombre] ?? [];
}
