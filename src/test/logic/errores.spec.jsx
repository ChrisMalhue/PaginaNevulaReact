import { describirError } from '../../logic/errores';

describe('describirError', () => {
  it('sin conexión (estado 0)', () => {
    expect(describirError({ estado: 0 }, 'cargar los eventos')).toContain('No se pudo cargar los eventos. No hay conexión');
  });
  it('401, 403, 404 y 5xx tienen su mensaje', () => {
    expect(describirError({ estado: 401 })).toContain('sesión');
    expect(describirError({ estado: 403 })).toContain('permisos');
    expect(describirError({ estado: 404 })).toContain('No se encontró');
    expect(describirError({ estado: 503 })).toContain('servidor tuvo un problema');
  });
  it('409 usa el mensaje del back si existe', () => {
    expect(describirError({ estado: 409, message: 'Tiene DJs asignados' }, 'eliminar el evento')).toBe('No se pudo eliminar el evento. Tiene DJs asignados');
  });
  it('otros errores usan su mensaje o uno genérico', () => {
    expect(describirError({ estado: 400, message: 'Dato inválido' })).toContain('Dato inválido');
    expect(describirError(undefined)).toContain('error inesperado');
  });
});
