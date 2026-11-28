import { estadosEvento } from '../data/estadosEvento';

export const valoresIniciales = {
  local: '',
  estado: estadosEvento[0],
  fecha: '',
  imagen: '',
  archivoImagen: null,
  link: '',
  horaInicio: '',
  horaTermino: '',
  genero: '',
  lineup: '',
};

const esUrl = (texto) => /^https:\/\/\S+$/i.test(texto.trim());
const esHora = (texto) => /^([01]\d|2[0-3]):[0-5]\d$/.test(texto);

const MAX_ARTISTAS = 30;
const MAX_GENERO = 50;
const MAX_TAMANO_IMAGEN = 32 * 1024 * 1024; // 32 MB (límite gratuito de ImgBB)

export function parsearLineup(texto = '') {
  const vistos = new Set();
  return texto
    .split(/[\n,]+/)
    .map((nombre) => nombre.trim())
    .filter((nombre) => {
      const clave = nombre.toLowerCase();
      if (!nombre || vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    });
}

export function validarEvento(valores, { imagenOriginal, modoApi = false } = {}) {
  const errores = {};
  const esProgramado = valores.estado === 'Programado';

  if (!valores.local.trim()) {
    errores.local = 'El local es obligatorio.';
  } else if (valores.local.trim().length < 3) {
    errores.local = 'El local debe tener al menos 3 caracteres.';
  }

  // Validación de imagen: archivo adjunto o imagen existente al editar
  if (valores.archivoImagen) {
    if (!valores.archivoImagen.type.startsWith('image/')) {
      errores.imagen = 'El archivo debe ser una imagen (JPG, PNG, WEBP, etc.).';
    } else if (valores.archivoImagen.size > MAX_TAMANO_IMAGEN) {
      errores.imagen = 'La imagen no puede superar los 32 MB.';
    }
  } else if (!valores.imagen.trim()) {
    errores.imagen = 'Debes adjuntar una imagen para el evento.';
  } else if (valores.imagen.trim() !== imagenOriginal && !esUrl(valores.imagen)) {
    errores.imagen = 'La imagen del evento no es válida.';
  }

  if (esProgramado) {
    if (!valores.fecha) {
      errores.fecha = 'La fecha es obligatoria para eventos programados.';
    } else {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      if (new Date(`${valores.fecha}T00:00:00`) < hoy) {
        errores.fecha = 'La fecha no puede ser anterior a hoy.';
      }
    }

    if (!valores.link.trim()) {
      errores.link = 'Los eventos programados necesitan un link de entradas.';
    } else if (!esUrl(valores.link)) {
      errores.link = 'Pega un link válido que empiece con https://';
    }
  } else if (valores.estado === 'Hoy') {
    if (!valores.fecha) {
      errores.fecha = 'La fecha es obligatoria para eventos de hoy.';
    } else {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      const fechaEvento = new Date(`${valores.fecha}T00:00:00`);
      if (fechaEvento < hoy) {
        errores.fecha = 'La fecha no puede ser anterior a hoy.';
      } else if (fechaEvento > hoy) {
        errores.fecha = 'Un evento con estado Hoy debe tener la fecha de hoy.';
      }
    }
    if (valores.link.trim() && !esUrl(valores.link)) {
      errores.link = 'Pega un link válido que empiece con https://';
    }
  } else {
    if (modoApi && !valores.fecha) {
      errores.fecha = 'La fecha es obligatoria.';
    }
  }

  const horaInicio = valores.horaInicio.trim();
  const horaTermino = valores.horaTermino.trim();
  if (modoApi && !horaInicio) {
    errores.horaInicio = 'La hora de inicio es obligatoria.';
  } else if (horaInicio && !esHora(horaInicio)) {
    errores.horaInicio = 'Usa el formato HH:MM, ej: 22:00.';
  } else if (!horaInicio && horaTermino) {
    errores.horaInicio = 'Indica también la hora de inicio.';
  }

  if (modoApi && !horaTermino) {
    errores.horaTermino = 'La hora de término es obligatoria.';
  } else if (horaTermino && !esHora(horaTermino)) {
    errores.horaTermino = 'Usa el formato HH:MM, ej: 04:00.';
  } else if (horaInicio && !horaTermino) {
    errores.horaTermino = 'Indica también la hora de término.';
  }

  if (valores.genero.trim().length > MAX_GENERO) {
    errores.genero = `Máximo ${MAX_GENERO} caracteres.`;
  }

  if (parsearLineup(valores.lineup).length > MAX_ARTISTAS) {
    errores.lineup = `Máximo ${MAX_ARTISTAS} artistas.`;
  }

  return errores;
}