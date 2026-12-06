import { render, screen } from '@testing-library/react';
import { AvisoEstado } from '../../../components/molecules/AvisoEstado';

describe('AvisoEstado (molecule)', () => {
  it('cargando: muestra el mensaje con role status', () => {
    render(<AvisoEstado mensaje="Cargando cosas…" />);
    expect(screen.getByRole('status').textContent).toContain('Cargando cosas…');
  });
  it('error: usa role alert, la clase de error y muestra la acción', () => {
    render(<AvisoEstado tipo="error" mensaje="Falló"><button type="button">Reintentar</button></AvisoEstado>);
    const alerta = screen.getByRole('alert');
    expect(alerta.className).toContain('aviso-estado-error');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });
});
