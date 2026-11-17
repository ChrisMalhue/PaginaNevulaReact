import { useState } from 'react';
import { EventosContext } from './EventosContext';
import { eventos as eventosData } from '../data/eventos';

// guarda la lista de eventos por encima de las rutas, así no se pierde al pasar
// de la galería a la página de detalle (y volver)
export function EventosProvider({ eventosIniciales = eventosData, children }) {
  const [eventos, setEventos] = useState(eventosIniciales);

  // el evento nuevo queda primero
  const agregarEvento = (nuevo) => setEventos((prev) => [nuevo, ...prev]);
  const eliminarEvento = (id) => setEventos((prev) => prev.filter((evento) => evento.id !== id));
  const actualizarEvento = (editado) =>
    setEventos((prev) => prev.map((evento) => (evento.id === editado.id ? editado : evento)));

  return (
    <EventosContext.Provider value={{ eventos, agregarEvento, eliminarEvento, actualizarEvento }}>
      {children}
    </EventosContext.Provider>
  );
}
