import { peticion } from './cliente';
import { guardarSesionJwt } from '../logic/sesion';

export async function loginConApi(correo, contrasena) {
  const respuesta = await peticion('/api/auth/login', {
    metodo: 'POST',
    cuerpo: {
      correo: correo.trim(),
      contrasena,
    },
    omitirAuth: true,
  });

  guardarSesionJwt(respuesta);
  return respuesta;
}

export async function registrarConApi({ usuario, correo, contrasena }) {
  const respuesta = await peticion('/api/auth/registro', {
    metodo: 'POST',
    cuerpo: {
      nombreUsuario: usuario.trim(),
      correo: correo.trim(),
      contrasena,
    },
    omitirAuth: true,
  });

  return respuesta;
}

export async function obtenerPerfilActual(signal) {
  return peticion('/api/auth/me', { signal });
}