import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import EventoDetalle from '../../pages/EventoDetalle';
import Eventos from '../../pages/Eventos';
import { EventosProvider } from '../../context/EventosProvider';
import { eventos } from '../../data/eventos';

const programado = {
  id: 20,
  imagen: 'programado.jpg',
  alt: 'Evento programado',
  local: 'Club Programado',
  estado: 'Programado',
  fecha: '2099-12-31',
  link: 'https://entradas.test/',
  horaInicio: '22:00',
  horaTermino: '04:00',
  lineup: ['DJ Uno', 'DJ Dos'],
  genero: 'Techno',
};

const finalizadoMinimo = {
  id: 21,
  imagen: 'minimo.jpg',
  alt: 'Evento mínimo',
  local: 'Club Mínimo',
  estado: 'Finalizado',
};

const renderDetalle = (ruta, lista = [programado, finalizadoMinimo]) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <EventosProvider eventosIniciales={lista}>
        <Routes>
          <Route path="/eventos/:id" element={<EventoDetalle />} />
          <Route path="/eventos" element={<p>Galería</p>} />
        </Routes>
      </EventosProvider>
    </MemoryRouter>
  );

describe('EventoDetalle (page)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('muestra nombre, foto, botón de compra, fecha, horario, line-up y género', () => {
    renderDetalle('/eventos/20');
    expect(screen.getByRole('heading', { level: 1, name: 'Club Programado' })).toBeTruthy();
    expect(screen.getByAltText('Evento programado').getAttribute('src')).toBe('programado.jpg');
    const comprar = screen.getByRole('button', { name: 'Comprar ticket' });
    expect(comprar.getAttribute('href')).toBe('https://entradas.test/');
    expect(comprar.getAttribute('target')).toBe('_blank');
    expect(screen.getByText('31/12/2099')).toBeTruthy();
    expect(screen.getByText('22:00 – 04:00')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Line-up' })).toBeTruthy();
    expect(screen.getByText('DJ Uno')).toBeTruthy();
    expect(screen.getByText('DJ Dos')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Género de música' })).toBeTruthy();
    expect(screen.getByText('Techno')).toBeTruthy();
  });

  it('omite lo que el evento no tiene: sin género, sin horario, sin line-up, sin fecha y sin botón de compra', () => {
    renderDetalle('/eventos/21');
    expect(screen.getByRole('heading', { level: 1, name: 'Club Mínimo' })).toBeTruthy();
    expect(screen.getByAltText('Evento mínimo')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Fecha' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Horario' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Line-up' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Género de música' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Comprar ticket' })).toBeNull();
  });

  it('un evento Finalizado con link no muestra el botón de compra (igual que la tarjeta)', () => {
    renderDetalle('/eventos/22', [{ ...programado, id: 22, estado: 'Finalizado' }]);
    expect(screen.getByRole('heading', { level: 1, name: 'Club Programado' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Comprar ticket' })).toBeNull();
  });

  it('con los eventos reales, el evento 6 muestra su horario y line-up y ningún género', () => {
    renderDetalle('/eventos/6', eventos);
    expect(screen.getByRole('heading', { level: 1, name: 'Casa FECH' })).toBeTruthy();
    expect(screen.getByText('15:00 – 21:00')).toBeTruthy();
    expect(screen.getByText('Derek Solari')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Género de música' })).toBeNull();
  });

  it('con un id que no existe muestra "Evento no encontrado" y el enlace para volver', () => {
    renderDetalle('/eventos/999');
    expect(screen.getByRole('heading', { name: 'Evento no encontrado' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Volver a la galería/ }).getAttribute('href')).toBe('/eventos#fotos');
  });

  it('el enlace "Volver a la galería" lleva a /eventos', () => {
    renderDetalle('/eventos/20');
    fireEvent.click(screen.getByRole('link', { name: /Volver a la galería/ }));
    expect(screen.getByText('Galería')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Club Programado' })).toBeNull();
  });

  it('flujo completo: el admin agrega un evento con género, abre su detalle y al volver el evento sigue ahí', () => {
    localStorage.setItem('logueado', 'true');
    localStorage.setItem('usuarioActivo', 'admin');
    render(
      <MemoryRouter initialEntries={['/eventos']}>
        <EventosProvider>
          <Routes>
            <Route path="/eventos" element={<Eventos />} />
            <Route path="/eventos/:id" element={<EventoDetalle />} />
          </Routes>
        </EventosProvider>
      </MemoryRouter>
    );

    const escribir = (etiqueta, valor) =>
      fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
    escribir('Estado', 'Finalizado');
    escribir('Local del evento', 'Club Admin');
    escribir('Imagen del evento', 'https://imagenes.test/admin.jpg');
    escribir('Género de música', 'Drum and Bass');
    escribir('Line-up', 'DJ Uno, DJ Dos');
    fireEvent.submit(screen.getByRole('button', { name: 'Agregar evento' }).closest('form'));

    fireEvent.click(screen.getByRole('link', { name: 'Ver detalles del evento en Club Admin' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Club Admin' })).toBeTruthy();
    expect(screen.getByText('Drum and Bass')).toBeTruthy();
    expect(screen.getByText('DJ Dos')).toBeTruthy();

    // al volver a la galería el evento agregado no se perdió
    fireEvent.click(screen.getByRole('link', { name: /Volver a la galería/ }));
    expect(screen.getByText('Local: Club Admin')).toBeTruthy();
  });

  it('pone título, descripción e imagen propios del evento y pide indexarlo', () => {
    renderDetalle('/eventos/20');
    expect(document.title).toBe('Evento en Club Programado (31/12/2099) | Nevula');
    expect(document.head.querySelector('meta[name="description"]').getAttribute('content'))
      .toBe('Evento de Nevula en Club Programado el 31/12/2099, de 22:00 a 04:00. Line-up: DJ Uno, DJ Dos. Género: Techno.');
    expect(document.head.querySelector('meta[name="robots"]').getAttribute('content')).toBe('index, follow');
  });

  it('usa el afiche del evento como imagen para compartir cuando es una URL completa', () => {
    renderDetalle('/eventos/23', [{ ...programado, id: 23, imagen: 'https://imagenes.test/afiche.jpg' }]);
    expect(document.head.querySelector('meta[property="og:image"]').getAttribute('content')).toBe('https://imagenes.test/afiche.jpg');
  });

  it('un evento que no existe pide a Google no indexar la página', () => {
    renderDetalle('/eventos/999');
    expect(document.title).toBe('Evento no encontrado | Nevula');
    expect(document.head.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex, nofollow');
  });
});
