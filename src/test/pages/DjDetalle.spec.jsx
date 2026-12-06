import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import DjDetalle from '../../pages/DjDetalle';
import { EventosProvider } from '../../context/EventosProvider';

const lista = [
  { id: 1, imagen: 'a.jpg', alt: 'A', local: 'Club Uno', estado: 'Finalizado', fecha: '2025-06-21', lineup: ['Derek Solari', 'Ghost'] },
  { id: 2, imagen: 'b.jpg', alt: 'B', local: 'Club Dos', estado: 'Finalizado', fecha: '2026-09-12', lineup: ['Derek Solari'] },
  { id: 3, imagen: 'c.jpg', alt: 'C', local: 'Club Tres', estado: 'Finalizado', fecha: '2026-01-01', lineup: ['Ghost'] },
];
const renderDj = (ruta, eventos = lista) => render(
  <MemoryRouter initialEntries={[ruta]}>
    <EventosProvider eventosIniciales={eventos} cargarDesdeApi={false}>
      <Routes>
        <Route path="/djs/:slug" element={<DjDetalle />} />
      </Routes>
    </EventosProvider>
  </MemoryRouter>
);

describe('DjDetalle (page)', () => {
  it('muestra el nombre y solo los eventos donde participó, con enlace a cada detalle', () => {
    renderDj('/djs/derek-solari');
    expect(screen.getByRole('heading', { level: 1, name: 'Derek Solari' })).toBeTruthy();
    expect(screen.getByText('Participó en 2 eventos de Nevula')).toBeTruthy();
    expect(screen.getByText('Local: Club Uno')).toBeTruthy();
    expect(screen.getByText('Local: Club Dos')).toBeTruthy();
    expect(screen.queryByText('Local: Club Tres')).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver detalles del evento en Club Dos' }).getAttribute('href')).toBe('/eventos/2');
  });
  it('con un solo evento usa el singular', () => {
    renderDj('/djs/ghost', [lista[0]]);
    expect(screen.getByText('Participó en 1 evento de Nevula')).toBeTruthy();
  });
  it('pone título propio, canonical-friendly y datos estructurados', () => {
    renderDj('/djs/derek-solari');
    expect(document.title).toContain('Derek Solari');
    expect(document.head.querySelector('meta[name="robots"]').getAttribute('content')).toBe('index, follow');
    expect(document.head.querySelector('script[type="application/ld+json"]').textContent).toContain('"Person"');
  });
  it('un DJ inexistente muestra el 404 y noindex', () => {
    renderDj('/djs/nadie');
    expect(screen.getByRole('heading', { name: 'DJ no encontrado' })).toBeTruthy();
    expect(document.head.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex, nofollow');
  });
});
