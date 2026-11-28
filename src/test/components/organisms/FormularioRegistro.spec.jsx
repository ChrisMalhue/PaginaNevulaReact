import { render, screen, fireEvent, act } from '@testing-library/react';
import { FormularioRegistro } from '../../../components/organisms/FormularioRegistro';

const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
const enviar = () => fireEvent.submit(screen.getByRole('button', { name: 'Registrarse' }).closest('form'));
const rellenar = () => {
  escribir('Nombre de usuario', 'nuevo_usuario');
  escribir('Correo', 'nuevo@correo.com');
  escribir('Contraseña', 'clave1234');
  escribir('Repetir contraseña', 'clave1234');
};
const respuesta = (datos, status) => Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => datos });

describe('FormularioRegistro (organism)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());
  it('renderiza los cuatro campos y el botón', () => {
    render(<FormularioRegistro />);
    ['Nombre de usuario', 'Correo', 'Contraseña', 'Repetir contraseña'].forEach(c => expect(screen.getByLabelText(c)).toBeTruthy());
    expect(screen.getByRole('button', { name: 'Registrarse' })).toBeTruthy();
  });
  it('al enviar vacío muestra los mensajes de error', () => {
    const fetchSpy = spyOn(window, 'fetch');
    render(<FormularioRegistro />);
    enviar();
    ['El nombre de usuario es obligatorio.', 'El correo es obligatorio.', 'La contraseña es obligatoria.', 'Repite la contraseña.'].forEach(m => expect(screen.getByText(m)).toBeTruthy());
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it('con datos válidos registra mediante la API, avisa y llama a onRegistrado', async () => {
    const fetchSpy = spyOn(window, 'fetch').and.callFake(() => respuesta({ id: 12, nombreUsuario: 'nuevo_usuario', correo: 'nuevo@correo.com' }, 201));
    const alerta = spyOn(window, 'alert');
    const onRegistrado = jasmine.createSpy('onRegistrado');
    render(<FormularioRegistro onRegistrado={onRegistrado} />);
    rellenar();
    await act(async () => { enviar(); });
    expect(fetchSpy).toHaveBeenCalledOnceWith(jasmine.stringMatching(/\/api\/auth\/registro$/), jasmine.objectContaining({ method: 'POST' }));
    if (fetchSpy.calls.any()) expect(JSON.parse(fetchSpy.calls.mostRecent().args[1].body)).toEqual({ nombreUsuario: 'nuevo_usuario', correo: 'nuevo@correo.com', contrasena: 'clave1234' });
    expect(alerta).toHaveBeenCalledOnceWith('Registrado exitosamente!');
    expect(onRegistrado).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Nombre de usuario').value).toBe('');
  });
  it('muestra el conflicto de registro sin notificar éxito', async () => {
    spyOn(window, 'fetch').and.callFake(() => respuesta({ mensaje: 'Conflicto' }, 409));
    const alerta = spyOn(window, 'alert');
    const onRegistrado = jasmine.createSpy('onRegistrado');
    render(<FormularioRegistro onRegistrado={onRegistrado} />);
    rellenar();
    await act(async () => { enviar(); });
    expect(screen.getByRole('alert').textContent).toContain('El nombre de usuario o el correo ya están registrados.');
    expect(alerta).not.toHaveBeenCalled();
    expect(onRegistrado).not.toHaveBeenCalled();
  });
});
