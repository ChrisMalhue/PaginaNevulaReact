import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FormularioCotizacion } from '../../../components/organisms/FormularioCotizacion';

const escribir = (etiqueta, valor) =>
  fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
const enviar = () =>
  fireEvent.submit(screen.getByRole('button', { name: 'Enviar solicitud' }).closest('form'));

function activarSesionUsuario() {
  localStorage.setItem('logueado', 'true');
  localStorage.setItem('usuarioActivo', 'usuario');
  localStorage.setItem('jwtToken', 'token-usuario-123');
  localStorage.setItem(
    'sesionDatos',
    JSON.stringify({ id: 2, nombreUsuario: 'usuario', correo: 'usuario@nevula.cl', rol: 'USUARIO' })
  );
}

describe('FormularioCotizacion (organism)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('renderiza el título, los campos y el botón de envío', () => {
    render(<FormularioCotizacion />);
    expect(screen.getByRole('heading', { name: '¿Quieres cotizar?' })).toBeTruthy();
    expect(screen.getByLabelText('Nombre')).toBeTruthy();
    expect(screen.getByLabelText('Telefono')).toBeTruthy();
    expect(screen.getByLabelText('Fecha del evento')).toBeTruthy();
    expect(screen.getByLabelText('¿Qué necesitas para tu evento?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Enviar solicitud' })).toBeTruthy();
  });

  it('sin sesión iniciada avisa que debe iniciar sesión y deshabilita el envío', () => {
    render(<FormularioCotizacion />);
    expect(screen.getByText(/iniciar sesión/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Enviar solicitud' }).disabled).toBeTrue();
  });

  it('con sesión de usuario al enviar vacío muestra errores de nombre, teléfono, fecha y detalles', async () => {
    activarSesionUsuario();
    spyOn(window, 'fetch').and.returnValue(
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({}),
      })
    );

    render(<FormularioCotizacion />);
    enviar();
    expect(screen.getByText('El nombre es obligatorio.')).toBeTruthy();
    expect(screen.getByText('El teléfono es obligatorio.')).toBeTruthy();
    expect(screen.getByText('La fecha del evento es obligatoria.')).toBeTruthy();
    expect(screen.getByText('La descripción del evento es obligatoria.')).toBeTruthy();
  });

  it('con datos válidos envía la cotización al backend, avisa y limpia el formulario', async () => {
    activarSesionUsuario();
    const fetchSpy = spyOn(window, 'fetch').and.callFake((url, opts) => {
      if (opts?.method === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 201,
          json: () =>
            Promise.resolve({
              id: 10,
              nombre: 'Juan Perez',
              telefono: '+56912345678',
              fechaEvento: '2099-12-31',
              descripcion: 'Cumpleaños para 80 personas',
            }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({}),
      });
    });

    render(<FormularioCotizacion />);
    escribir('Nombre', 'Juan Perez');
    escribir('Telefono', '912345678');
    escribir('Fecha del evento', '2099-12-31');
    escribir('¿Qué necesitas para tu evento?', 'Cumpleaños para 80 personas');
    enviar();

    expect(await screen.findByText('Recibimos tu solicitud, te contactaremos en breve.')).toBeTruthy();
    const postCall = fetchSpy.calls.all().find((c) => c.args[1]?.method === 'POST');
    expect(postCall).toBeTruthy();
    expect(JSON.parse(postCall.args[1].body)).toEqual({
      nombre: 'Juan Perez',
      telefono: '+56912345678',
      fechaEvento: '2099-12-31',
      descripcion: 'Cumpleaños para 80 personas',
    });

    await waitFor(() => expect(screen.getByLabelText('Nombre').value).toBe(''));
  });

  it('pide confirmación antes de eliminar una cotización y muestra aviso al borrarla', async () => {
    activarSesionUsuario();
    spyOn(window, 'confirm').and.returnValue(true);
    const fetchSpy = spyOn(window, 'fetch').and.callFake((url, opts) => {
      if (opts?.method === 'DELETE') {
        return Promise.resolve({ ok: true, status: 204 });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            _embedded: {
              cotizaciones: [
                {
                  id: 15,
                  nombre: 'Maria Soto',
                  telefono: '+56987654321',
                  fechaEvento: '2099-11-20',
                  descripcion: 'Matrimonio en Santiago',
                },
              ],
            },
          }),
      });
    });

    render(<FormularioCotizacion />);
    const btnEliminar = await screen.findByRole('button', { name: 'Eliminar' });
    fireEvent.click(btnEliminar);

    expect(window.confirm).toHaveBeenCalled();
    expect(await screen.findByText('La cotización fue eliminada correctamente.')).toBeTruthy();
    expect(fetchSpy.calls.all().some((c) => c.args[1]?.method === 'DELETE')).toBeTrue();
  });
});
