import { render, screen, fireEvent, act } from '@testing-library/react';
import { FormularioLogin } from '../../../components/organisms/FormularioLogin';

const enviar = (contrasena) => {
  fireEvent.change(screen.getByLabelText('Correo'), { target: { value: 'admin@nevula.cl' } });
  fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: contrasena } });
  fireEvent.submit(screen.getByRole('button', { name: 'Iniciar sesión' }).closest('form'));
};
const respuesta = (datos, status) => Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => datos });

describe('FormularioLogin (organism)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());
  it('renderiza los campos de correo y contraseña y el botón', () => {
    render(<FormularioLogin />);
    expect(screen.getByLabelText('Correo')).toBeTruthy();
    expect(screen.getByLabelText('Contraseña')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Iniciar sesión' })).toBeTruthy();
  });
  it('oculta la contraseña y exige ambos campos', () => {
    render(<FormularioLogin />);
    const correo = screen.getByLabelText('Correo');
    const contrasena = screen.getByLabelText('Contraseña');
    expect(correo.type).toBe('email');
    expect(contrasena.type).toBe('password');
    expect(correo.required).toBeTrue();
    expect(contrasena.required).toBeTrue();
  });
  it('con credenciales incorrectas muestra el error y no inicia sesión', async () => {
    spyOn(window, 'fetch').and.callFake(() => respuesta({ mensaje: 'Correo o contraseña incorrectos' }, 401));
    const onLoginExitoso = jasmine.createSpy('onLoginExitoso');
    render(<FormularioLogin onLoginExitoso={onLoginExitoso} />);
    await act(async () => { enviar('incorrecta'); });
    expect(await screen.findByText('Correo o contraseña incorrectos')).toBeTruthy();
    expect(localStorage.getItem('logueado')).toBeNull();
    expect(localStorage.getItem('jwtToken')).toBeNull();
    expect(onLoginExitoso).not.toHaveBeenCalled();
  });
  it('con credenciales válidas guarda el JWT, rol y usuario y ejecuta el callback', async () => {
    const fetchSpy = spyOn(window, 'fetch').and.callFake(() => respuesta({
      token: 'jwt-de-prueba-123', tipo: 'Bearer',
      usuario: { id: 1, nombreUsuario: 'admin', correo: 'admin@nevula.cl', rol: { id: 2, nombre: 'ADMIN' } },
    }, 200));
    const onLoginExitoso = jasmine.createSpy('onLoginExitoso');
    render(<FormularioLogin onLoginExitoso={onLoginExitoso} />);
    await act(async () => { enviar('secreta123'); });
    expect(fetchSpy).toHaveBeenCalledOnceWith(jasmine.stringMatching(/\/api\/auth\/login$/), jasmine.objectContaining({ method: 'POST' }));
    if (fetchSpy.calls.any()) expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body)).toEqual({ correo: 'admin@nevula.cl', contrasena: 'secreta123' });
    expect(onLoginExitoso).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('logueado')).toBe('true');
    expect(localStorage.getItem('usuarioActivo')).toBe('admin');
    expect(localStorage.getItem('jwtToken')).toBe('jwt-de-prueba-123');
    expect(JSON.parse(localStorage.getItem('sesionDatos'))).toEqual({ id: 1, nombreUsuario: 'admin', correo: 'admin@nevula.cl', rol: 'ADMIN' });
  });
});
