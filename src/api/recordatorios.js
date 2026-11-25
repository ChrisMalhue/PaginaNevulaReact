import { peticion, extraerLista } from './cliente';

// Obtiene la lista padre (/api/recordatorios) del usuario autenticado o la crea si no existe aún
export async function obtenerOCrearListaRecordatorios(signal) {
  const datos = await peticion('/api/recordatorios', { signal });
  const listas = extraerLista(datos, 'recordatorios');
  if (listas.length > 0) return listas[0];

  return peticion('/api/recordatorios', { metodo: 'POST', signal });
}

// Devuelve los ítems guardados en /api/recordatorios-evento del usuario autenticado
export async function obtenerRecordatoriosEventoApi(signal) {
  const datos = await peticion('/api/recordatorios-evento', { signal });
  return extraerLista(datos, 'recordatoriosEvento');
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
