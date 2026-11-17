import { createContext, useContext } from 'react';

export const EventosContext = createContext(null);

// la galería y la página de detalle leen la misma lista de eventos desde aquí
export function useEventos() {
  const contexto = useContext(EventosContext);
  if (!contexto) {
    throw new Error('useEventos debe usarse dentro de <EventosProvider>');
  }
  return contexto;
}
