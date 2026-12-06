import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import EventoDetalle from '../../pages/EventoDetalle';
import Eventos from '../../pages/Eventos';
import { EventosProvider } from '../../context/EventosProvider';
import { eventos } from '../../data/eventos';

const programado = { id: 20, imagen: 'programado.jpg', alt: 'Evento programado', local: 'Club Programado', estado: 'Programado', fecha: '2099-12-31', link: 'https://entradas.test/', horaInicio: '22:00', horaTermino: '04:00', lineup: ['DJ Uno', 'DJ Dos'], genero: 'Techno' };
const finalizadoMinimo = { id: 21, imagen: 'minimo.jpg', alt: 'Evento mínimo', local: 'Club Mínimo', estado: 'Finalizado' };
const renderDetalle = (ruta, lista = [programado, finalizadoMinimo]) => render(
  <MemoryRouter initialEntries={[ruta]}>
    <EventosProvider eventosIniciales={lista} cargarDesdeApi={false}>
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
  it('muestra nombre, foto, compra, fecha, horario, line-up y género', () => {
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
  it('omite los campos opcionales ausentes', () => {
    renderDetalle('/eventos/21');
    expect(screen.getByRole('heading', { level: 1, name: 'Club Mínimo' })).toBeTruthy();
    expect(screen.getByAltText('Evento mínimo')).toBeTruthy();
    ['Fecha', 'Horario', 'Line-up', 'Género de música'].forEach(name => expect(screen.queryByRole('heading', { name })).toBeNull());
    expect(screen.queryByRole('button', { name: 'Comprar ticket' })).toBeNull();
  });
  it('un evento Finalizado con link no muestra el botón de compra', () => {
    renderDetalle('/eventos/22', [{ ...programado, id: 22, estado: 'Finalizado' }]);
    expect(screen.getByRole('heading', { level: 1, name: 'Club Programado' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Comprar ticket' })).toBeNull();
  });
  it('el evento real 6 muestra horario y line-up pero no género', () => {
    renderDetalle('/eventos/6', eventos);
    expect(screen.getByRole('heading', { level: 1, name: 'Casa FECH' })).toBeTruthy();
    expect(screen.getByText('15:00 – 21:00')).toBeTruthy();
    expect(screen.getByText('Derek Solari')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Género de música' })).toBeNull();
  });
  it('con un id inexistente muestra un aviso y el enlace para volver', () => {
    renderDetalle('/eventos/999');
    expect(screen.getByRole('heading', { name: 'Evento no encontrado' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Volver a la galería/ }).getAttribute('href')).toBe('/eventos#fotos');
  });
  it('el enlace Volver a la galería lleva a /eventos', () => {
    renderDetalle('/eventos/20');
    fireEvent.click(screen.getByRole('link', { name: /Volver a la galería/ }));
    expect(screen.getByText('Galería')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Club Programado' })).toBeNull();
  });
  it('el admin agrega un evento con un archivo y DJs; el detalle y la galería lo conservan', async () => {
    localStorage.setItem('logueado', 'true');
    localStorage.setItem('usuarioActivo', 'admin');
    await act(async () => {
      render(
        <MemoryRouter initialEntries={['/eventos']}>
          <EventosProvider cargarDesdeApi={false}>
            <Routes>
              <Route path="/eventos" element={<Eventos />} />
              <Route path="/eventos/:id" element={<EventoDetalle />} />
            </Routes>
          </EventosProvider>
        </MemoryRouter>
      );
    });
    const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
    escribir('Estado', 'Finalizado');
    escribir('Local del evento', 'Club Admin');
    const archivo = new File([Uint8Array.from(atob('UklGRjoAAABXRUJQVlA4IC4AAADQAQCdASoCAAIAAUAmJaACdLoB+AADsAD++LUX/zNDPJR5cP/SbPE2eJs+AAAA'), c => c.charCodeAt(0))], 'admin.webp', { type: 'image/webp' });
    fireEvent.change(screen.getByLabelText('Imagen del evento'), { target: { files: [archivo] } });
    escribir('Género de música', 'Drum and Bass');
    for (const dj of ['DJ Uno', 'DJ Dos']) {
      escribir('Line-up', dj);
      fireEvent.click(screen.getByRole('button', { name: '+ Añadir DJ' }));
    }
    await act(async () => {
      fireEvent.submit(screen.getByRole('button', { name: 'Agregar evento' }).closest('form'));
    });
    fireEvent.click(await screen.findByRole('link', { name: 'Ver detalles del evento en Club Admin' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Club Admin' })).toBeTruthy();
    expect(screen.getByAltText('Afiche del evento de Nevula en Club Admin').getAttribute('src')).toMatch(/^blob:/);
    expect(screen.getByText('Drum and Bass')).toBeTruthy();
    expect(screen.getByText('DJ Dos')).toBeTruthy();
    await act(async () => { fireEvent.click(screen.getByRole('link', { name: /Volver a la galería/ })); });
    expect(screen.getByText('Local: Club Admin')).toBeTruthy();
  });
  it('pone título, descripción y robots propios del evento', () => {
    renderDetalle('/eventos/20');
    expect(document.title).toBe('Evento en Club Programado (31/12/2099) | Nevula');
    expect(document.head.querySelector('meta[name="description"]').getAttribute('content')).toBe('Evento de Nevula en Club Programado el 31/12/2099, de 22:00 a 04:00. Line-up: DJ Uno, DJ Dos. Género: Techno.');
    expect(document.head.querySelector('meta[name="robots"]').getAttribute('content')).toBe('index, follow');
  });
  it('usa la URL del afiche como imagen para compartir', () => {
    renderDetalle('/eventos/23', [{ ...programado, id: 23, imagen: 'https://imagenes.test/afiche.jpg' }]);
    expect(document.head.querySelector('meta[property="og:image"]').getAttribute('content')).toBe('https://imagenes.test/afiche.jpg');
  });
  it('un evento inexistente no se indexa', () => {
    renderDetalle('/eventos/999');
    expect(document.title).toBe('Evento no encontrado | Nevula');
    expect(document.head.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex, nofollow');
  });
  it('cada DJ del line-up enlaza a su página de eventos', () => {
    renderDetalle('/eventos/20');
    expect(screen.getByRole('link', { name: 'Ver los eventos de DJ Uno' }).getAttribute('href')).toBe('/djs/dj-uno');
    expect(screen.getByRole('link', { name: 'Ver los eventos de DJ Dos' }).getAttribute('href')).toBe('/djs/dj-dos');
  });
});
