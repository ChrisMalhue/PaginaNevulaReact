export const valoresIniciales = { nombre: '', telefono: '', fecha: '', detalles: '' };

export function normalizarTelefonoChileno(valor) {
  const limpio = String(valor || '').replace(/[\s-]/g, '');
  if (/^\+569\d{8}$/.test(limpio)) return limpio;
  if (/^569\d{8}$/.test(limpio)) return `+${limpio}`;
  if (/^9\d{8}$/.test(limpio)) return `+56${limpio}`;
  return limpio;
}

export function validarCotizacion(valores) {
  const errores = {};
  const nombre = valores.nombre.trim();
  if (!nombre) {
    errores.nombre = 'El nombre es obligatorio.';
  } else if (nombre.length < 3) {
    errores.nombre = 'El nombre debe tener al menos 3 caracteres.';
  } else if (nombre.length > 100) {
    errores.nombre = 'El nombre puede tener como máximo 100 caracteres.';
  } else if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]+$/.test(nombre)) {
    errores.nombre = 'El nombre solo puede tener letras.';
  }

  const tel = String(valores.telefono || '').replace(/[\s-]/g, '');
  if (!tel) {
    errores.telefono = 'El teléfono es obligatorio.';
  } else if (!/^(\+56|56)?9\d{8}$/.test(tel)) {
    errores.telefono = 'Ingresa un celular válido, ej: +56912345678.';
  }

  if (!valores.fecha) {
    errores.fecha = 'La fecha del evento es obligatoria.';
  } else {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    if (new Date(`${valores.fecha}T00:00:00`) < hoy) {
      errores.fecha = 'La fecha no puede ser anterior a hoy.';
    }
  }

  const detalles = valores.detalles.trim();
  if (!detalles) {
    errores.detalles = 'La descripción del evento es obligatoria.';
  } else if (detalles.length > 1000) {
    errores.detalles = 'Máximo 1000 caracteres.';
  }

  return errores;
}
