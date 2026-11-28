import { peticion, extraerLista } from './cliente';

// "15:00:00" (LocalTime del back) -> "15:00" (lo que usa el front)
const hhmm = (hora) => (hora ? hora.slice(0, 5) : hora);

// Convierte un evento del back (objetos anidados) a la forma plana que ya usa el front.
// Así ninguna página ni componente tiene que cambiar.
export function adaptarEvento(e, lineup = []) {
  return {
    id: e.id,
    imagen: e.imagen?.url,
    alt: e.imagen?.descripcion || `Afiche del evento en ${e.local?.nombre}`,
    local: e.local?.nombre,
    estado: e.estado?.nombre,
    fecha: e.fecha,
    horaInicio: hhmm(e.horaInicio),
    horaTermino: hhmm(e.horaFin),
    link: e.linkEntradas || undefined,
    genero: e.genero || undefined,
    lineup,
  };
}

export async function obtenerEventos(signal) {
  // 2 llamadas en total (no una por evento): eventos + todos los line-ups juntos
  const [datosEventos, datosLineup] = await Promise.all([
    peticion('/api/eventos', { signal }),
    peticion('/api/djs-evento', { signal }),
  ]);

  const lineupPorEvento = {};
  extraerLista(datosLineup, 'djsEvento')
    .sort((a, b) => a.orden - b.orden)
    .forEach((ed) => {
      (lineupPorEvento[ed.evento.id] ??= []).push(ed.dj.nombre);
    });

  return extraerLista(datosEventos, 'eventos').map((e) => adaptarEvento(e, lineupPorEvento[e.id]));
}

async function resolverEstado(nombreEstado) {
  const datos = await peticion('/api/estados');
  const estados = extraerLista(datos, 'estados');
  const encontrado = estados.find((e) => e.nombre.toLowerCase() === nombreEstado.trim().toLowerCase());
  if (!encontrado) {
    throw new Error(`El estado "${nombreEstado}" no existe en el servidor.`);
  }
  return encontrado;
}

async function resolverLocal(nombreLocal) {
  const limpio = nombreLocal.trim();
  const datos = await peticion('/api/locales');
  const locales = extraerLista(datos, 'locales');
  const existente = locales.find((l) => l.nombre.trim().toLowerCase() === limpio.toLowerCase());
  if (existente) return existente;

  const datosComunas = await peticion('/api/comunas');
  const comunas = extraerLista(datosComunas, 'comunas');
  const comunaDefault =
    comunas.find((c) => c.nombre.trim().toLowerCase() === 'santiago') || comunas[0];
  if (!comunaDefault) {
    throw new Error('No hay comunas registradas en el servidor para crear el local.');
  }

  return peticion('/api/locales', {
    metodo: 'POST',
    cuerpo: {
      nombre: limpio,
      direccion: null,
      mapaUrl: null,
      comuna: { id: comunaDefault.id },
    },
  });
}

async function resolverImagen(urlImagen, descripcion) {
  const limpia = urlImagen.trim();
  const buscar = async () => {
    const datos = await peticion('/api/imagenes');
    return extraerLista(datos, 'imagenes').find((img) => img.url.trim() === limpia);
  };

  const existente = await buscar();
  if (existente) return existente;

  try {
    return await peticion('/api/imagenes', {
      metodo: 'POST',
      cuerpo: {
        url: limpia,
        descripcion: descripcion || null,
      },
    });
  } catch (err) {
    if (err.estado === 409) {
      const trasConflicto = await buscar();
      if (trasConflicto) return trasConflicto;
    }
    throw err;
  }
}

async function sincronizarLineup(eventoId, lineup = [], limpiarAnteriores = false) {
  if (limpiarAnteriores) {
    const datosAnteriores = await peticion(`/api/djs-evento?eventoId=${eventoId}`);
    const anteriores = extraerLista(datosAnteriores, 'djsEvento');
    for (const ed of anteriores) {
      await peticion(`/api/djs-evento/${ed.id}`, { metodo: 'DELETE' });
    }
  }

  if (!lineup || lineup.length === 0) return;

  const datosDjs = await peticion('/api/djs');
  const djsPorNombre = new Map(
    extraerLista(datosDjs, 'djs').map((dj) => [dj.nombre.trim().toLowerCase(), dj])
  );

  for (let i = 0; i < lineup.length; i += 1) {
    const nombreDj = lineup[i].trim();
    const clave = nombreDj.toLowerCase();
    let dj = djsPorNombre.get(clave);

    if (!dj) {
      try {
        dj = await peticion('/api/djs', {
          metodo: 'POST',
          cuerpo: { nombre: nombreDj },
        });
      } catch (err) {
        if (err.estado === 409) {
          const recargaDjs = await peticion('/api/djs');
          dj = extraerLista(recargaDjs, 'djs').find((d) => d.nombre.trim().toLowerCase() === clave);
        }
        if (!dj) throw err;
      }
      djsPorNombre.set(clave, dj);
    }

    await peticion('/api/djs-evento', {
      metodo: 'POST',
      cuerpo: {
        evento: { id: eventoId },
        dj: { id: dj.id },
        orden: i + 1,
      },
    });
  }
}

function construirCuerpoEvento(evento, { local, estado, imagen }) {
  const admiteLink = evento.estado === 'Programado' || evento.estado === 'Hoy';
  return {
    fecha: evento.fecha,
    horaInicio: evento.horaInicio,
    horaFin: evento.horaTermino,
    local: { id: local.id },
    estado: { id: estado.id },
    imagen: { id: imagen.id },
    linkEntradas: admiteLink && evento.link ? evento.link.trim() : null,
    genero: evento.genero ? evento.genero.trim() : null,
  };
}

export async function crearEventoEnApi(evento) {
  const [estado, local, imagen] = await Promise.all([
    resolverEstado(evento.estado),
    resolverLocal(evento.local),
    resolverImagen(evento.imagen, evento.alt),
  ]);

  const guardado = await peticion('/api/eventos', {
    metodo: 'POST',
    cuerpo: construirCuerpoEvento(evento, { local, estado, imagen }),
  });

  const lineup = evento.lineup || [];
  await sincronizarLineup(guardado.id, lineup, false);
  return adaptarEvento(guardado, lineup);
}

export async function actualizarEventoEnApi(evento) {
  const eventoPrevio = await peticion(`/api/eventos/${evento.id}`).catch(() => null);
  const imagenPreviaId = eventoPrevio?.imagen?.id;

  const [estado, local, imagen] = await Promise.all([
    resolverEstado(evento.estado),
    resolverLocal(evento.local),
    resolverImagen(evento.imagen, evento.alt),
  ]);

  const actualizado = await peticion(`/api/eventos/${evento.id}`, {
    metodo: 'PUT',
    cuerpo: construirCuerpoEvento(evento, { local, estado, imagen }),
  });

  const lineup = evento.lineup || [];
  await sincronizarLineup(actualizado.id, lineup, true);

  // Si cambió de imagen, intentamos borrar la anterior de Neon si ya nadie la usa
  if (imagenPreviaId && imagenPreviaId !== imagen.id) {
    try {
      await peticion(`/api/imagenes/${imagenPreviaId}`, { metodo: 'DELETE' });
    } catch (err) {
      if (err?.estado !== 409 && err?.estado !== 404) {
        console.warn('No se pudo eliminar la imagen anterior en Neon:', err);
      }
    }
  }

  return adaptarEvento(actualizado, lineup);
}

export async function eliminarEventoEnApi(id) {
  // 1. Obtener el evento antes de eliminarlo para conocer el ID de su imagen en Neon
  const eventoActual = await peticion(`/api/eventos/${id}`).catch(() => null);
  const imagenId = eventoActual?.imagen?.id;

  // 2. Eliminar relaciones dependientes (line-up y recordatorios)
  const [datosDjs, datosRecordatorios] = await Promise.all([
    peticion(`/api/djs-evento?eventoId=${id}`),
    peticion(`/api/recordatorios-evento?eventoId=${id}`),
  ]);

  for (const ed of extraerLista(datosDjs, 'djsEvento')) {
    await peticion(`/api/djs-evento/${ed.id}`, { metodo: 'DELETE' });
  }
  for (const rec of extraerLista(datosRecordatorios, 'recordatoriosEvento')) {
    await peticion(`/api/recordatorios-evento/${rec.id}`, { metodo: 'DELETE' });
  }

  // 3. Eliminar el evento
  await peticion(`/api/eventos/${id}`, { metodo: 'DELETE' });

  // 4. Eliminar la imagen de Neon (si otro evento la usa, el back responde 409 y se omite)
  if (imagenId) {
    try {
      await peticion(`/api/imagenes/${imagenId}`, { metodo: 'DELETE' });
    } catch (err) {
      if (err?.estado !== 409 && err?.estado !== 404) {
        console.warn('No se pudo eliminar la imagen asociada en Neon:', err);
      }
    }
  }
}

export async function obtenerDjs(signal) {
  const datos = await peticion('/api/djs', { signal });
  return extraerLista(datos, 'djs').sort((a, b) => a.nombre.localeCompare(b.nombre));
}

export async function crearDjEnApi(nombre) {
  return peticion('/api/djs', {
    metodo: 'POST',
    cuerpo: { nombre: nombre.trim() },
  });
}

/* global __IMGBB_API_KEY__ */
const IMGBB_API_KEY =
  typeof __IMGBB_API_KEY__ !== 'undefined' ? __IMGBB_API_KEY__ : '';

async function convertirAWebp(archivo, calidad = 0.85, anchoMaximo = 1200) {
  // Si ya es WebP, lo devolvemos tal cual
  if (archivo.type === 'image/webp') return archivo;

  const urlTemporal = URL.createObjectURL(archivo);
  try {
    const img = await new Promise((resolve, reject) => {
      const imagen = new Image();
      imagen.onload = () => resolve(imagen);
      imagen.onerror = () => reject(new Error('No se pudo procesar la imagen seleccionada.'));
      imagen.src = urlTemporal;
    });

    // Redimensiona proporcionalmente solo si supera el ancho máximo
    let { width, height } = img;
    if (width > anchoMaximo) {
      height = Math.round((height * anchoMaximo) / width);
      width = anchoMaximo;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    const blobWebp = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo convertir la imagen a WebP.'))),
        'image/webp',
        calidad
      );
    });

    const nombreBase = archivo.name.replace(/\.[^.]+$/, '') || 'evento';
    return new File([blobWebp], `${nombreBase}.webp`, { type: 'image/webp' });
  } finally {
    URL.revokeObjectURL(urlTemporal);
  }
}

export async function subirImagenImgbb(archivo) {
  if (!IMGBB_API_KEY) {
    throw new Error('Falta configurar VITE_IMGBB_API_KEY en el archivo .env');
  }

  const archivoWebp = await convertirAWebp(archivo);

  const formData = new FormData();
  formData.append('image', archivoWebp);

  let respuesta;
  try {
    respuesta = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new Error('No se pudo conectar con ImgBB para subir la imagen.');
  }

  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !datos?.success || !datos?.data?.url) {
    throw new Error(datos?.error?.message || 'Error al subir la imagen a ImgBB.');
  }

  return datos.data.url;
}