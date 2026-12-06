import { useEffect, useState } from 'react';
import { EventosContext } from './EventosContext';
import { eventos as eventosData } from '../data/eventos';
import {
  obtenerEventos,
  crearEventoEnApi,
  actualizarEventoEnApi,
  eliminarEventoEnApi,
} from '../api/eventos';
import { describirError } from '../logic/errores';
import { leerEventosCache, guardarEventosCache } from '../logic/cacheEventos';

// guarda la lista de eventos por encima de las rutas, así no se pierde al pasar
// de la galería a la página de detalle (y volver)
//
// cargarDesdeApi=true  -> pide y persiste los eventos en el back (lo usa App.jsx)
// cargarDesdeApi=false -> usa eventosIniciales / data local (lo usan los tests)
export function EventosProvider({ eventosIniciales = eventosData, cargarDesdeApi = false, children }) {
  const [eventos, setEventos] = useState(() => {
    if (!cargarDesdeApi) return eventosIniciales;
    return leerEventosCache() ?? [];
  });
  const [cargando, setCargando] = useState(() => (cargarDesdeApi ? leerEventosCache() === null : false));
  const [error, setError] = useState(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!cargarDesdeApi) return;
    const controlador = new AbortController();
    obtenerEventos(controlador.signal)
      .then((lista) => {
        setEventos(lista);
        guardarEventosCache(lista);
        setError(null);
      })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        console.error('No se pudieron cargar los eventos:', e);
        // mensaje claro según el tipo de fallo (sin conexión, servidor caído...)
        setError(describirError(e, 'cargar los eventos'));
      })
      .finally(() => {
        if (!controlador.signal.aborted) setCargando(false);
      });
    return () => controlador.abort();
  }, [cargarDesdeApi, intento]);

  const recargar = () => {
    setError(null);
    if (eventos.length === 0) setCargando(true);
    setIntento((n) => n + 1);
  };

  // el evento nuevo queda primero
  const agregarEvento = async (nuevo) => {
    if (!cargarDesdeApi) {
      setEventos((prev) => [nuevo, ...prev]);
      return nuevo;
    }
    const creado = await crearEventoEnApi(nuevo);
    setEventos((prev) => {
      const siguiente = [creado, ...prev];
      guardarEventosCache(siguiente);
      return siguiente;
    });
    return creado;
  };

  const eliminarEvento = async (id) => {
    if (!cargarDesdeApi) {
      setEventos((prev) => prev.filter((evento) => evento.id !== id));
      return;
    }
    await eliminarEventoEnApi(id);
    setEventos((prev) => {
      const siguiente = prev.filter((evento) => evento.id !== id);
      guardarEventosCache(siguiente);
      return siguiente;
    });
  };

  const actualizarEvento = async (editado) => {
    if (!cargarDesdeApi) {
      setEventos((prev) => prev.map((evento) => (evento.id === editado.id ? editado : evento)));
      return editado;
    }
    const guardado = await actualizarEventoEnApi(editado);
    setEventos((prev) => {
      const siguiente = prev.map((evento) => (evento.id === guardado.id ? guardado : evento));
      guardarEventosCache(siguiente);
      return siguiente;
    });
    return guardado;
  };

  return (
    <EventosContext.Provider
      value={{
        eventos,
        cargando,
        error,
        recargar,
        cargarDesdeApi,
        agregarEvento,
        eliminarEvento,
        actualizarEvento,
      }}
    >
      {children}
    </EventosContext.Provider>
  );
}
