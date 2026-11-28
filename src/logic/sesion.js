const CLAVE = 'logueado';
const CLAVE_USUARIO = 'usuarioActivo';
const CLAVE_TOKEN = 'jwtToken';
const CLAVE_SESION = 'sesionDatos';
const USUARIO_ADMIN = 'admin';

function leerSesionGuardada() {
  try {
    const raw = localStorage.getItem(CLAVE_SESION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function obtenerToken() {
  try {
    return localStorage.getItem(CLAVE_TOKEN) || null;
  } catch {
    return null;
  }
}

export function obtenerSesion() {
  return leerSesionGuardada();
}

export function estaLogueado() {
  try {
    return localStorage.getItem(CLAVE) === 'true' && !!localStorage.getItem(CLAVE_USUARIO);
  } catch {
    return false;
  }
}

export function obtenerUsuarioActivo() {
  try {
    return localStorage.getItem(CLAVE_USUARIO);
  } catch {
    return null;
  }
}

export function esAdmin() {
  if (!estaLogueado()) return false;
  const sesion = leerSesionGuardada();
  if (sesion?.rol) {
    return sesion.rol.toUpperCase() === 'ADMIN';
  }
  const usuario = obtenerUsuarioActivo();
  return !!usuario && usuario.toLowerCase() === USUARIO_ADMIN;
}

export function guardarSesionJwt({ token, usuario }) {
  const nombre = usuario?.nombreUsuario || usuario?.correo || '';
  const rol = usuario?.rol?.nombre || 'USUARIO';
  localStorage.setItem(CLAVE, 'true');
  localStorage.setItem(CLAVE_USUARIO, nombre);
  localStorage.setItem(CLAVE_TOKEN, token);
  localStorage.setItem(
    CLAVE_SESION,
    JSON.stringify({
      id: usuario?.id ?? null,
      nombreUsuario: nombre,
      correo: usuario?.correo || null,
      rol,
    })
  );
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE);
  localStorage.removeItem(CLAVE_USUARIO);
  localStorage.removeItem(CLAVE_TOKEN);
  localStorage.removeItem(CLAVE_SESION);
}