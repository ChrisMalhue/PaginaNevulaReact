import { render as renderBase, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TarjetaEvento } from '../../../components/molecules/TarjetaEvento';

const eventoProgramado = {
  id: 7,
  imagen: 'evento.jpg',
  alt: 'Evento de prueba',
  local: 'Casa Test',
  estado: 'Programado',
  fecha: '2099-12-31',
  link: 'https://entradas.test/',
  horaInicio: '22:00',
  horaTermino: '04:00',
  lineup: ['DJ Uno', 'DJ Dos'],
  genero: 'Techno',
};

// la tarjeta usa <Link> del router, así que siempre se renderiza dentro de un Router
const render = (ui) => renderBase(<MemoryRouter>{ui}</MemoryRouter>);

describe('TarjetaEvento (molecule)', () => {
  it('muestra imagen, local, estado y fecha, y el botón "Comprar ticket" solo en eventos Programados con link', () => {
    const { unmount } = render(<TarjetaEvento {...eventoProgramado} />);
    expect(screen.getByAltText('Evento de prueba')).toBeTruthy();
    expect(screen.getByText('Local: Casa Test')).toBeTruthy();
    expect(screen.getByText('Estado: Programado')).toBeTruthy();
    expect(screen.getByText('Fecha: 31/12/2099')).toBeTruthy();
    expect(screen.getByText('Comprar ticket').getAttribute('href')).toBe('https://entradas.test/');
    unmount();

    render(<TarjetaEvento {...eventoProgramado} estado="Finalizado" />);
    expect(screen.queryByText('Comprar ticket')).toBeNull();
    expect(screen.queryByRole('button', { name: /(Editar|Eliminar) evento/ })).toBeNull();
  });

  it('llama a onToggleRecordatorio con la campanita, a onEditar con el botón de editar y a onEliminar solo si el admin confirma', () => {
    const onToggle = jasmine.createSpy('onToggle');
    const onEditar = jasmine.createSpy('onEditar');
    const onEliminar = jasmine.createSpy('onEliminar');
    const confirmar = spyOn(window, 'confirm');
    render(
      <TarjetaEvento
        {...eventoProgramado}
        onToggleRecordatorio={onToggle}
        onEditar={onEditar}
        onEliminar={onEliminar}
      />
    );

    screen.getByLabelText('Recordarme este evento').click();
    expect(onToggle).toHaveBeenCalledWith(7);

    screen.getByRole('button', { name: 'Editar evento Casa Test' }).click();
    expect(onEditar).toHaveBeenCalledWith(7);

    confirmar.and.returnValue(false);
    screen.getByRole('button', { name: 'Eliminar evento Casa Test' }).click();
    expect(onEliminar).not.toHaveBeenCalled();

    confirmar.and.returnValue(true);
    screen.getByRole('button', { name: 'Eliminar evento Casa Test' }).click();
    expect(onEliminar).toHaveBeenCalledWith(7);
  });

  it('"Ver detalles" es un enlace a la página del evento y la tarjeta ya no muestra horario, line-up ni género', () => {
    const { unmount } = render(<TarjetaEvento {...eventoProgramado} />);
    const enlace = screen.getByRole('link', { name: 'Ver detalles del evento en Casa Test' });
    expect(enlace.textContent).toBe('Ver detalles');
    expect(enlace.getAttribute('href')).toBe('/eventos/7');
    // ya no hay dropdown: nada que expandir y nada de esos datos dentro de la tarjeta
    expect(screen.queryByRole('button', { name: /detalles/i })).toBeNull();
    expect(screen.queryByText(/Horario/)).toBeNull();
    expect(screen.queryByText('Line-up')).toBeNull();
    expect(screen.queryByText('DJ Uno')).toBeNull();
    expect(screen.queryByText(/Género/)).toBeNull();
    unmount();

    // el enlace aparece siempre, aunque el evento no tenga horario, line-up ni género
    render(<TarjetaEvento id={8} imagen="x.jpg" alt="Sin detalles" local="Club" estado="Finalizado" />);
    expect(screen.getByRole('link', { name: 'Ver detalles del evento en Club' }).getAttribute('href')).toBe('/eventos/8');
  });
});
