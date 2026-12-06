import { StrictMode } from 'react';
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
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

  it('pide confirmación en un cuadro antes de eliminar una cotización y muestra aviso al borrarla', async () => {
    activarSesionUsuario();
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

    // se abre el cuadro de confirmación y todavía no se borra nada
    const cuadro = within(await screen.findByRole('dialog'));
    expect(cuadro.getByText(/¿Seguro que quieres eliminar la cotización de Maria Soto/)).toBeTruthy();
    expect(fetchSpy.calls.all().some((c) => c.args[1]?.method === 'DELETE')).toBeFalse();

    fireEvent.click(cuadro.getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByText('La cotización fue eliminada correctamente.')).toBeTruthy();
    expect(fetchSpy.calls.all().some((c) => c.args[1]?.method === 'DELETE')).toBeTrue();
  });

  it('"Cancelar" en el cuadro de confirmación no elimina la cotización', async () => {
    activarSesionUsuario();
    const fetchSpy = spyOn(window, 'fetch').and.returnValue(
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            _embedded: {
              cotizaciones: [
                { id: 15, nombre: 'Maria Soto', telefono: '+56987654321', fechaEvento: '2099-11-20', descripcion: 'Matrimonio' },
              ],
            },
          }),
      })
    );

    render(<FormularioCotizacion />);
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar' }));
    const cuadro = within(await screen.findByRole('dialog'));
    fireEvent.click(cuadro.getByRole('button', { name: 'Cancelar' }));

    expect(fetchSpy.calls.all().some((c) => c.args[1]?.method === 'DELETE')).toBeFalse();
    expect(screen.queryByText('La cotización fue eliminada correctamente.')).toBeNull();
  });

  describe('lista de cotizaciones: cargando y errores', () => {
    const respuesta = (datos, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => datos });
    const activarAdmin = () => {
      localStorage.setItem('logueado', 'true');
      localStorage.setItem('usuarioActivo', 'admin');
      localStorage.setItem('jwtToken', 'token-admin');
      localStorage.setItem('sesionDatos', JSON.stringify({ id: 1, nombreUsuario: 'admin', correo: 'admin@nevula.cl', rol: 'ADMIN' }));
    };

    it('el admin ve "Cargando cotizaciones…" y luego la lista', async () => {
      activarAdmin();
      let resolver;
      spyOn(window, 'fetch').and.returnValue(new Promise((r) => { resolver = r; }));
      render(<FormularioCotizacion />);
      expect(screen.getAllByRole('status').some((el) => el.textContent.includes('Cargando cotizaciones'))).toBeTrue();
      resolver(respuesta({ _embedded: { cotizaciones: [{ id: 1, nombre: 'Ana', telefono: '+56911111111', fechaEvento: '2099-01-02', descripcion: 'Boda' }] } }));
      await waitFor(() => expect(screen.getByText('Ana')).toBeTruthy());
      expect(screen.queryByText(/Cargando cotizaciones/)).toBeNull();
    });

    it('si falla la carga muestra el error con botón Reintentar que vuelve a pedir la lista', async () => {
      activarAdmin();
      const fetchSpy = spyOn(window, 'fetch').and.returnValues(
        Promise.resolve(respuesta({ mensaje: 'caído' }, 500)),
        Promise.resolve(respuesta({ _embedded: { cotizaciones: [] } }))
      );
      render(<FormularioCotizacion />);
      await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('No se pudo cargar las cotizaciones'));
      fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
      await waitFor(() => expect(screen.getByText('Aún no hay cotizaciones registradas.')).toBeTruthy());
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it('en StrictMode (doble efecto) el "cargando" no se apaga antes de que llegue la lista', async () => {
      activarAdmin();
      let resolver;
      let llamadas = 0;
      spyOn(window, 'fetch').and.callFake((url, opts) => {
        llamadas += 1;
        // la primera petición se cancela (como hace StrictMode); la segunda queda pendiente
        if (llamadas === 1) {
          return new Promise((_, rechazar) => opts.signal.addEventListener('abort', () => rechazar(new DOMException('abortada', 'AbortError'))));
        }
        return new Promise((r) => { resolver = r; });
      });
      render(<StrictMode><FormularioCotizacion /></StrictMode>);
      await act(async () => { await Promise.resolve(); });
      expect(screen.queryByText('Aún no hay cotizaciones registradas.')).toBeNull();
      expect(screen.getAllByRole('status').some((el) => el.textContent.includes('Cargando cotizaciones'))).toBeTrue();
      resolver(respuesta({ _embedded: { cotizaciones: [] } }));
      await waitFor(() => expect(screen.getByText('Aún no hay cotizaciones registradas.')).toBeTruthy());
    });
  });
});