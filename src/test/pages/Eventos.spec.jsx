import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EventosProvider } from '../../context/EventosContext';
import Eventos from '../../pages/Eventos';

const eventosPrueba = [
  {
    id: 1,
    imagen: '/evento1.webp',
    alt: 'Evento 1',
    local: 'Club Subterráneo',
    estado: 'Programado',
    fecha: '2099-12-31',
    link: 'https://tickets.example.com',
  },
];

function activarSesionUsuario() {
  localStorage.setItem('logueado', 'true');
  localStorage.setItem('usuarioActivo', 'usuario');
  localStorage.setItem('jwtToken', 'token-usuario-123');
  localStorage.setItem(
    'sesionDatos',
    JSON.stringify({ id: 2, nombreUsuario: 'usuario', correo: 'usuario@nevula.cl', rol: 'USUARIO' })
  );
}

function renderEventos() {
  return render(
    <MemoryRouter>
      <EventosProvider>
        <Eventos />
      </EventosProvider>
    </MemoryRouter>
  );
}

describe('Eventos (page - Parte 5 Recordatorios)', () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('cacheEventos', JSON.stringify(eventosPrueba));
  });

  afterEach(() => localStorage.clear());

  it('sin sesión iniciada no muestra la sección Mis recordatorios ni campanitas', async () => {
    spyOn(window, 'fetch').and.returnValue(
      Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) })
    );

    renderEventos();
    expect(screen.queryByRole('heading', { name: 'Mis recordatorios' })).toBeNull();
    expect(screen.queryByLabelText('Recordarme este evento')).toBeNull();
  });

  it('con sesión iniciada carga los recordatorios desde el backend y permite activar/desactivar la campanita', async () => {
    activarSesionUsuario();

    const fetchSpy = spyOn(window, 'fetch').and.callFake((url, opts) => {
      const metodo = opts?.method || 'GET';
      if (url.includes('/api/recordatorios-evento') && metodo === 'GET') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({}),
        });
      }
      if (url.includes('/api/recordatorios-evento') && metodo === 'POST') {
        return Promise.resolve({
          ok: true,
          status: 201,
          json: () =>
            Promise.resolve({
              id: 77,
              recordatorio: { id: 5 },
              evento: { id: 1 },
            }),
        });
      }
      if (url.includes('/api/recordatorios-evento/77') && metodo === 'DELETE') {
        return Promise.resolve({ ok: true, status: 204 });
      }
      if (url.includes('/api/recordatorios') && metodo === 'GET') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              _embedded: { recordatorios: [{ id: 5 }] },
            }),
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
    });

    renderEventos();

    const btnCampana = await screen.findByLabelText('Recordarme este evento');
    fireEvent.click(btnCampana);

    await waitFor(() => {
      expect(screen.getAllByLabelText('Quitar recordatorio').length).toBeGreaterThan(0);
    });

    const postCall = fetchSpy.calls
      .all()
      .find((c) => c.args[0].includes('/api/recordatorios-evento') && c.args[1]?.method === 'POST');
    expect(postCall).toBeTruthy();
    expect(JSON.parse(postCall.args[1].body)).toEqual({
      recordatorio: { id: 5 },
      evento: { id: 1 },
    });

    fireEvent.click(screen.getAllByLabelText('Quitar recordatorio')[0]);

    await waitFor(() => {
      expect(screen.getByLabelText('Recordarme este evento')).toBeTruthy();
    });
    expect(
      fetchSpy.calls
        .all()
        .some((c) => c.args[0].includes('/api/recordatorios-evento/77') && c.args[1]?.method === 'DELETE')
    ).toBeTrue();
  });
});
