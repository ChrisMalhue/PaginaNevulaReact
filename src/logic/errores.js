// Convierte un error de la API (ErrorApi, ver api/cliente.js) en un mensaje claro para mostrar en pantalla.
// "accion" completa la frase inicial: describirError(err, 'eliminar el evento') -> "No se pudo eliminar el evento. ..."
export function describirError(error, accion = 'completar la operación') {
  const estado = error?.estado;
  let detalle;

  if (estado === 0) {
    detalle = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo (si el servidor estaba en reposo, puede tardar unos segundos en despertar).';
  } else if (estado === 401) {
    detalle = 'Tu sesión expiró o no es válida. Inicia sesión nuevamente.';
  } else if (estado === 403) {
    detalle = 'No tienes permisos para realizar esta acción.';
  } else if (estado === 404) {
    detalle = 'No se encontró el recurso solicitado; puede que ya no exista.';
  } else if (estado === 409) {
    detalle = error?.message || 'Hay un conflicto con los datos existentes (por ejemplo, el evento tiene DJs o recordatorios asociados).';
  } else if (estado >= 500) {
    detalle = 'El servidor tuvo un problema. Inténtalo nuevamente en unos minutos.';
  } else {
    detalle = error?.message || 'Ocurrió un error inesperado.';
  }

  return `No se pudo ${accion}. ${detalle}`;
}
