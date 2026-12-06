import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import NoEncontrado from '../../pages/NoEncontrado';

describe('NoEncontrado (page)', () => {
  it('muestra el 404 con enlaces para volver y se marca noindex', () => {
    render(
      <MemoryRouter initialEntries={['/no-existe']}>
        <Routes>
          <Route path="*" element={<NoEncontrado />} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('404');
    expect(screen.getByRole('link', { name: 'Ir al inicio' }).getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Ver eventos' })).toBeTruthy();
    expect(document.title).toBe('Página no encontrada | Nevula');
    expect(document.head.querySelector('meta[name="robots"]').getAttribute('content')).toBe('noindex, nofollow');
  });
});
