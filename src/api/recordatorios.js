import { peticion, extraerLista } from './cliente';
import { obtenerSesion } from '../logic/sesion';

// Evita crear listas duplicadas cuando React StrictMode o dos llamadas concurrentes
// consultan al mismo tiempo antes de que termine el primer POST.
const promesasListaPorUsuario = new Map();

// Obtiene la lista padre (/api/recordatorios) del usuario autenticado o la crea si no existe aún
export async function obtenerOCrearListaRecordatorios(signal) {
  const sesion = obtenerSesion();
  const usuarioId = Number(sesion?.id);
  if (!usuarioId) return null;

  if (!promesasListaPorUsuario.has(usuarioId)) {
    const promesa = (async () => {
      const datos = await peticion(`/api/recordatorios?usuarioId=${usuarioId}`);
      const listas = extraerLista(datos, 'recordatorios').filter(
        (r) => Number(r.usuario?.id) === usuarioId
      );
      if (listas.length > 0) return listas[0];

      return peticion('/api/recordatorios', {
        metodo: 'POST',
        cuerpo: { usuario: { id: usuarioId } },
      });
    })().finally(() => {
      promesasListaPorUsuario.delete(usuarioId);
    });

    promesasListaPorUsuario.set(usuarioId, promesa);
  }

  return promesasListaPorUsuario.get(usuarioId);
}

// Devuelve solo los ítems guardados en /api/recordatorios-evento que pertenecen al usuario autenticado
export async function obtenerRecordatoriosEventoApi(signal) {
  const sesion = obtenerSesion();
  const usuarioId = Number(sesion?.id);
  if (!usuarioId) return [];

  const listaUsuario = await obtenerOCrearListaRecordatorios(signal);
  if (!listaUsuario?.id) return [];

  const datos = await peticion(`/api/recordatorios-evento?recordatorioId=${listaUsuario.id}`, {
    signal,
  });

  return extraerLista(datos, 'recordatoriosEvento').filter(
    (item) =>
      Number(item.recordatorio?.id) === Number(listaUsuario.id) ||
      Number(item.recordatorio?.usuario?.id) === usuarioId
  );
}

// Activa la campanita creando la relación recordatorio <-> evento
export async function agregarRecordatorioEventoApi(recordatorioId, eventoId) {
  return peticion('/api/recordatorios-evento', {
    metodo: 'POST',
    cuerpo: {
      recordatorio: { id: Number(recordatorioId) },
      evento: { id: Number(eventoId) },
    },
  });
}

// Desactiva la campanita eliminando el registro de /api/recordatorios-evento/{id}
export async function eliminarRecordatorioEventoApi(recordatorioEventoId) {
  return peticion(`/api/recordatorios-evento/${recordatorioEventoId}`, {
    metodo: 'DELETE',
  });
}