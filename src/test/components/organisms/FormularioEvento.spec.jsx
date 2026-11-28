import { render, screen, fireEvent, act } from '@testing-library/react';
import { FormularioEvento } from '../../../components/organisms/FormularioEvento';
import { EventosContext } from '../../../context/EventosContext';

const escribir = (etiqueta, valor) => fireEvent.change(screen.getByLabelText(etiqueta), { target: { value: valor } });
const enviar = (nombre = 'Agregar evento') => fireEvent.submit(screen.getByRole('button', { name: nombre }).closest('form'));
const adjuntar = () => {
  const archivo = new File([Uint8Array.from(atob('UklGRjoAAABXRUJQVlA4IC4AAADQAQCdASoCAAIAAUAmJaACdLoB+AADsAD++LUX/zNDPJR5cP/SbPE2eJs+AAAA'), c => c.charCodeAt(0))], 'afiche.webp', { type: 'image/webp' });
  fireEvent.change(screen.getByLabelText('Imagen del evento'), { target: { files: [archivo] } });
  return archivo;
};
const agregarDj = (nombre) => {
  escribir('Line-up', nombre);
  fireEvent.click(screen.getByRole('button', { name: '+ Añadir DJ' }));
};

describe('FormularioEvento (organism)', () => {
  it('renderiza los campos actuales y valida una hora sin su pareja', () => {
    const onAgregar = jasmine.createSpy('onAgregar');
    render(<FormularioEvento onAgregar={onAgregar} />);
    expect(screen.getByRole('heading', { name: 'Agregar evento' })).toBeTruthy();
    expect(screen.getByLabelText('Local del evento')).toBeTruthy();
    expect(screen.getByLabelText('Estado')).toBeTruthy();
    expect(screen.getByLabelText('Imagen del evento').type).toBe('file');
    expect(screen.getByLabelText('Hora de inicio').type).toBe('time');
    expect(screen.getByLabelText('Hora de término').type).toBe('time');
    expect(screen.getByLabelText('Género de música')).toBeTruthy();
    expect(screen.getByLabelText('Line-up').tagName).toBe('INPUT');
    expect(screen.getByRole('button', { name: '+ Añadir DJ' }).disabled).toBeTrue();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull();
    expect(screen.getByLabelText('Link para comprar entradas').disabled).toBeFalse();
    escribir('Estado', 'Finalizado');
    expect(screen.getByLabelText('Fecha del evento').disabled).toBeFalse();
    expect(screen.getByLabelText('Link para comprar entradas').disabled).toBeTrue();
    escribir('Local del evento', 'Club Test');
    adjuntar();
    escribir('Hora de inicio', '22:00');
    enviar();
    expect(screen.getByText('Indica también la hora de término.')).toBeTruthy();
    expect(onAgregar).not.toHaveBeenCalled();
  });

  it('agrega un evento válido, evita DJs duplicados y permite omitir campos opcionales en modo local', async () => {
    const onAgregar = jasmine.createSpy('onAgregar').and.resolveTo(undefined);
    const crearUrl = spyOn(URL, 'createObjectURL').and.callThrough();
    render(<FormularioEvento onAgregar={onAgregar} />);
    escribir('Estado', 'Finalizado');
    escribir('Local del evento', 'Club Test');
    const archivo = adjuntar();
    expect(screen.getByAltText('Vista previa del afiche')).toBeTruthy();
    escribir('Fecha del evento', '2025-06-21');
    escribir('Hora de inicio', '22:00');
    escribir('Hora de término', '04:00');
    escribir('Género de música', 'Techno');
    ['DJ Uno', 'DJ Dos', 'dj uno', 'DJ Tres'].forEach(agregarDj);
    expect(screen.getByText('Seleccionados (3)')).toBeTruthy();
    await act(async () => { enviar(); });
    expect(crearUrl).toHaveBeenCalledWith(archivo);
    expect(onAgregar).toHaveBeenCalledOnceWith(jasmine.objectContaining({
      local: 'Club Test', estado: 'Finalizado', imagen: jasmine.stringMatching(/^blob:/),
      alt: 'Afiche del evento de Nevula en Club Test', fecha: '2025-06-21',
      horaInicio: '22:00', horaTermino: '04:00', genero: 'Techno',
      lineup: ['DJ Uno', 'DJ Dos', 'DJ Tres'],
    }));
    // El formulario debe quedar limpio tras guardar.
    expect(screen.getByLabelText('Local del evento').value).toBe('');
    escribir('Estado', 'Finalizado');
    escribir('Local del evento', 'Otro Club');
    adjuntar();
    await act(async () => { enviar(); });
    expect(onAgregar).toHaveBeenCalledTimes(2);
    const evento = onAgregar.calls.mostRecent().args[0];
    expect(evento.local).toBe('Otro Club');
    expect(evento.fecha).toBeUndefined();
    expect(evento.horaInicio).toBeUndefined();
    expect(evento.genero).toBeUndefined();
    expect(evento.lineup).toBeUndefined();
    expect(evento.imagen).toMatch(/^blob:/);
  });

  it('edita conservando el id, la imagen y los DJs; permite cancelar', async () => {
    const onGuardar = jasmine.createSpy('onGuardar').and.resolveTo(undefined);
    const onCancelar = jasmine.createSpy('onCancelar');
    const eventoEditando = { id: 5, imagen: '/assets/imagen-interna.webp', alt: 'Evento 5',
      local: 'Club Viejo', estado: 'Finalizado', fecha: '2025-06-21', horaInicio: '22:00',
      horaTermino: '03:00', genero: 'House', lineup: ['DJ Uno', 'DJ Dos'] };
    render(<FormularioEvento eventoEditando={eventoEditando} onGuardar={onGuardar} onCancelar={onCancelar} />);
    expect(screen.getByRole('heading', { name: 'Editar evento' })).toBeTruthy();
    expect(screen.getByLabelText('Local del evento').value).toBe('Club Viejo');
    expect(screen.getByLabelText('Fecha del evento').value).toBe('2025-06-21');
    expect(screen.getByLabelText('Género de música').value).toBe('House');
    expect(screen.getByText('DJ Uno')).toBeTruthy();
    expect(screen.getByText('DJ Dos')).toBeTruthy();
    expect(screen.getByAltText('Vista previa del afiche').getAttribute('src')).toBe(eventoEditando.imagen);
    escribir('Local del evento', 'Club Nuevo');
    await act(async () => { enviar('Guardar cambios'); });
    expect(onGuardar).toHaveBeenCalledWith(jasmine.objectContaining({
      id: 5, local: 'Club Nuevo', imagen: eventoEditando.imagen, fecha: '2025-06-21',
      horaInicio: '22:00', horaTermino: '03:00', genero: 'House', lineup: ['DJ Uno', 'DJ Dos'],
    }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelar).toHaveBeenCalledTimes(1);
  });

  it('soporta los cuatro estados del backend', () => {
    render(<FormularioEvento onAgregar={() => {}} />);
    expect(Array.from(screen.getByLabelText('Estado').options, o => o.value))
      .toEqual(['Programado', 'Hoy', 'Finalizado', 'Cancelado']);
    escribir('Estado', 'Hoy');
    expect(screen.getByLabelText('Link para comprar entradas').disabled).toBeFalse();
    escribir('Estado', 'Cancelado');
    expect(screen.getByLabelText('Link para comprar entradas').disabled).toBeTrue();
  });

  it('en modo API sube un archivo a ImgBB y entrega la URL devuelta sin usar la red', async () => {
    const urlImagen = 'https://imagenes.test/afiche.webp';
    const fetchSpy = spyOn(window, 'fetch').and.callFake(async (url) => {
      if (String(url).includes('/api/djs')) return { ok: true, status: 200, json: async () => ({ _embedded: { djs: [] } }) };
      if (String(url).startsWith('https://api.imgbb.com/1/upload?')) return { ok: true, status: 200, json: async () => ({ success: true, data: { url: urlImagen } }) };
      throw new Error(`Petición no prevista: ${url}`);
    });
    const onAgregar = jasmine.createSpy('onAgregar').and.resolveTo(undefined);
    await act(async () => {
      render(<EventosContext.Provider value={{ cargarDesdeApi: true }}><FormularioEvento onAgregar={onAgregar} /></EventosContext.Provider>);
    });
    escribir('Estado', 'Finalizado');
    escribir('Local del evento', 'Club API');
    escribir('Fecha del evento', '2025-06-21');
    escribir('Hora de inicio', '22:00');
    escribir('Hora de término', '04:00');
    const archivo = adjuntar();
    await act(async () => { enviar(); });
    const subida = fetchSpy.calls.allArgs().find(([url]) => String(url).includes('api.imgbb.com/1/upload'));
    expect(subida).toBeDefined();
    if (subida) {
      expect(subida[1].method).toBe('POST');
      expect(subida[1].body.get('image').name).toBe(archivo.name);
    }
    expect(onAgregar).toHaveBeenCalledOnceWith(jasmine.objectContaining({ local: 'Club API', imagen: urlImagen }));
  });
});
