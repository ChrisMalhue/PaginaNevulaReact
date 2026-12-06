import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ErrorBoundary } from '../../../components/organisms/ErrorBoundary';

let debeFallar = true;
function Bomba() {
  if (debeFallar) throw new Error('boom');
  return <p>Todo bien</p>;
}

describe('ErrorBoundary (organism)', () => {
  beforeEach(() => { debeFallar = true; spyOn(console, 'error'); });

  it('muestra el aviso 500 en vez de dejar la pantalla en blanco', () => {
    render(<MemoryRouter><ErrorBoundary><Bomba /></ErrorBoundary></MemoryRouter>);
    expect(screen.getByRole('heading', { name: 'Algo salió mal' })).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain('500');
  });

  it('"Reintentar" vuelve a dibujar la página', () => {
    render(<MemoryRouter><ErrorBoundary><Bomba /></ErrorBoundary></MemoryRouter>);
    debeFallar = false;
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(screen.getByText('Todo bien')).toBeTruthy();
  });

  it('sin errores muestra el contenido normal', () => {
    debeFallar = false;
    render(<MemoryRouter><ErrorBoundary><Bomba /></ErrorBoundary></MemoryRouter>);
    expect(screen.getByText('Todo bien')).toBeTruthy();
  });
});
