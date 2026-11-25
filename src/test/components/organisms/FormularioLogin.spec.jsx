import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { FormularioLogin } from '../../../components/organisms/FormularioLogin';

describe('FormularioLogin (organism)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('renderiza los campos de correo y contraseña y el botón', () => {
    render(<FormularioLogin />);
    expect(screen.getByLabelText('Correo')).toBeTruthy();
    expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeTruthy();
  });

  it('el campo de contraseña oculta lo que se escribe y ambos campos son obligatorios', () => {
    render(<FormularioLogin />);
    const correo = screen.getByLabelText('Correo');
    const contrasena = screen.getByLabelText('Contraseña');
    expect(correo.getAttribute('type')).toBe('email');
    expect(contrasena.getAttribute('type')).toBe('password');
    expect(correo.required).toBeTrue();
    expect(contrasena.required).toBeTrue();
  });

  it('con credenciales incorrectas muestra el error en pantalla y no inicia sesión', async () => {
    spyOn(window, 'fetch').and.returnValue(
      Promise.resolve({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ mensaje: 'Correo o contraseña incorrectos' }),
      })
    );

    render(<FormularioLogin />);
    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'admin@nevula.cl' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'incorrecta' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Iniciar sesión' }).closest('form'));

    expect(await screen.findByText('Correo o contraseña incorrectos')).toBeTruthy();
    expect(localStorage.getItem('logueado')).toBeNull();
    expect(localStorage.getItem('jwtToken')).toBeNull();
  });

  it('con credenciales válidas guarda el token JWT, rol y datos del usuario', async () => {
    spyOn(window, 'fetch').and.returnValue(
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({
            token: 'jwt-de-prueba-123',
            tipo: 'Bearer',
            usuario: {
              id: 1,
              nombreUsuario: 'admin',
              correo: 'admin@nevula.cl',
              rol: { id: 2, nombre: 'ADMIN' },
            },
          }),
      })
    );

    const onLoginExitoso = jasmine.createSpy('onLoginExitoso');
    render(<FormularioLogin onLoginExitoso={onLoginExitoso} />);

    fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'admin@nevula.cl' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'secreta123' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Iniciar sesión' }).closest('form'));

    await waitFor(() => expect(onLoginExitoso).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem('logueado')).toBe('true');
    expect(localStorage.getItem('usuarioActivo')).toBe('admin');
    expect(localStorage.getItem('jwtToken')).toBe('jwt-de-prueba-123');
    expect(JSON.parse(localStorage.getItem('sesionDatos')).rol).toBe('ADMIN');
  });
});
