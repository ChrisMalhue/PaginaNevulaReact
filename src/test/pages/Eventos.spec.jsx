import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EventosProvider } from '../../context/EventosProvider';
import Eventos from '../../pages/Eventos';

const eventosPrueba = [{ id: 1, imagen: '/evento1.webp', alt: 'Evento 1', local: 'Club Subterráneo', estado: 'Programado', fecha: '2099-12-31', link: 'https://tickets.example.com' }];
function activarSesionUsuario() {
  localStorage.setItem('logueado', 'true');
  localStorage.setItem('usuarioActivo', 'usuario');
  localStorage.setItem('jwtToken', 'token-usuario-123');
  localStorage.setItem('sesionDatos', JSON.stringify({ id: 2, nombreUsuario: 'usuario', correo: 'usuario@nevula.cl', rol: 'USUARIO' }));
}
function renderEventos() {
  return render(<MemoryRouter><EventosProvider eventosIniciales={eventosPrueba} cargarDesdeApi={false}><Eventos /></EventosProvider></MemoryRouter>);
}
const respuesta = (datos, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => datos });

describe('Eventos (page - Recordatorios)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());
  it('sin sesión no muestra Mis recordatorios ni campanitas', () => {
    const fetchSpy = spyOn(window, 'fetch');
    renderEventos();
    expect(screen.getByText('Local: Club Subterráneo')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Mis recordatorios' })).toBeNull();
    expect(screen.queryByLabelText('Recordarme este evento')).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it('carga recordatorios y permite activar y desactivar la campanita', async () => {
    activarSesionUsuario();
    const fetchSpy = spyOn(window, 'fetch').and.callFake(async (url, opts) => {
      const ruta = new URL(String(url), window.location.origin).pathname;
      const metodo = opts?.method || 'GET';
      if (ruta === '/api/recordatorios' && metodo === 'GET') {
        return respuesta({ _embedded: { recordatorios: [{ id: 5, usuario: { id: 2 } }] } });
      }
      if (ruta === '/api/recordatorios-evento' && metodo === 'GET') {
        return respuesta({ _embedded: { recordatoriosEvento: [] } });
      }
      if (ruta === '/api/recordatorios-evento' && metodo === 'POST') {
        return respuesta({ id: 77, recordatorio: { id: 5 }, evento: { id: 1 } }, 201);
      }
      if (ruta === '/api/recordatorios-evento/77' && metodo === 'DELETE') {
        return new Response(null, { status: 204 });
      }
      throw new Error(`Petición no prevista: ${metodo} ${ruta}`);
    });
    await act(async () => { renderEventos(); });
    const campana = await screen.findByLabelText('Recordarme este evento');
    await act(async () => { fireEvent.click(campana); });
    const quitar = await screen.findAllByLabelText('Quitar recordatorio');
    expect(quitar.length).toBeGreaterThan(0);
    const post = fetchSpy.calls.allArgs().find(([url, opts]) => String(url).includes('/api/recordatorios-evento') && opts?.method === 'POST');
    expect(post).toBeDefined();
    if (post) expect(JSON.parse(post[1].body)).toEqual({ recordatorio: { id: 5 }, evento: { id: 1 } });
    await act(async () => { fireEvent.click(quitar[0]); });
    expect(await screen.findByLabelText('Recordarme este evento')).toBeTruthy();
    expect(screen.queryAllByLabelText('Quitar recordatorio').length).toBe(0);
    expect(fetchSpy.calls.allArgs().some(([url, opts]) => String(url).includes('/api/recordatorios-evento/77') && opts?.method === 'DELETE')).toBeTrue();
  });
});

describe('Eventos (page - errores visibles)', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());
  it('si falla la campanita muestra el error en pantalla', async () => {
    activarSesionUsuario();
    spyOn(window, 'fetch').and.callFake(async (url, opts) => {
      const ruta = new URL(String(url), window.location.origin).pathname;
      const metodo = opts?.method || 'GET';
      if (ruta === '/api/recordatorios' && metodo === 'GET') return respuesta({ _embedded: { recordatorios: [{ id: 5, usuario: { id: 2 } }] } });
      if (ruta === '/api/recordatorios-evento' && metodo === 'GET') return respuesta({ _embedded: { recordatoriosEvento: [] } });
      return respuesta({ mensaje: 'caído' }, 500);
    });
    renderEventos();
    await act(async () => { await Promise.resolve(); });
    await act(async () => { fireEvent.click(screen.getByLabelText('Recordarme este evento')); });
    await act(async () => { await Promise.resolve(); });
    const alerta = screen.getAllByRole("alert").find((a) => a.textContent.includes('No se pudo actualizar el recordatorio'));
    expect(alerta).toBeTruthy();
  });
});
