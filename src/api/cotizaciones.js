import { peticion, extraerLista } from './cliente';
import { normalizarTelefonoChileno } from '../logic/validarCotizacion';

export async function crearCotizacionApi(valores) {
  return peticion('/api/cotizaciones', {
    metodo: 'POST',
    cuerpo: {
      nombre: valores.nombre.trim(),
      telefono: normalizarTelefonoChileno(valores.telefono),
      fechaEvento: valores.fecha,
      descripcion: valores.detalles.trim(),
    },
  });
}

export async function obtenerCotizacionesApi(usuarioId, signal) {
  const query = usuarioId ? `?usuarioId=${encodeURIComponent(usuarioId)}` : '';
  const datos = await peticion(`/api/cotizaciones${query}`, { signal });
  return extraerLista(datos, 'cotizaciones');
}

export async function eliminarCotizacionApi(id) {
  return peticion(`/api/cotizaciones/${id}`, { metodo: 'DELETE' });
}
