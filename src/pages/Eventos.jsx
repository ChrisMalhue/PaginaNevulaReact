import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Spinner } from 'react-bootstrap';
import { Caluga } from '../components/atoms/Caluga';
import Button from '../components/atoms/Button';
import Text from '../components/atoms/Text';
import { Seo } from '../components/atoms/Seo';
import { List } from '../components/atoms/List';
import { ListItem } from '../components/atoms/ListItem';
import { TarjetaEvento } from '../components/molecules/TarjetaEvento';
import { FormularioEvento } from '../components/organisms/FormularioEvento';
import { comoTrabajamos } from '../data/comoTrabajamos';
import { useEventos } from '../context/EventosContext';
import { estaLogueado, obtenerUsuarioActivo, esAdmin } from '../logic/sesion';
import { esProximo } from '../logic/fechasEventos';
import { obtenerRecordatorios, guardarRecordatorios } from '../logic/recordatorios';
import '../styles/pages/Eventos.css';

const { titulo, parrafo, introPasos, pasos } = comoTrabajamos;

function Eventos() {
  const logueado = estaLogueado();
  const usuario = obtenerUsuarioActivo();

  // la lista vive en el context para que la página de detalle vea los mismos eventos
  const {
    eventos: listaEventos,
    cargando,
    error,
    recargar,
    agregarEvento,
    eliminarEvento: quitarEvento,
    actualizarEvento,
  } = useEventos();
  // evento que el admin está editando en el formulario (null = el formulario agrega uno nuevo)
  const [eventoEditando, setEventoEditando] = useState(null);
  // los recordatorios son por usuario: solo se cargan los de quien tiene la sesión iniciada
  const [recordatorios, setRecordatorios] = useState(() =>
    logueado ? obtenerRecordatorios(usuario) : []
  );

  // al volver desde el detalle (/eventos#fotos) el router no baja solo hasta la sección
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  // solo el admin puede borrar eventos
  const admin = esAdmin();
  const eliminarEvento = async (id) => {
    try {
      await quitarEvento(id);
      // Si justo se estaba editando el evento que se borró, se cierra la edición
      if (eventoEditando?.id === id) setEventoEditando(null);
    } catch (err) {
      window.alert(err?.message || 'No se pudo eliminar el evento.');
    }
  };

  // editar: el formulario de abajo se carga con el evento elegido (solo admin)
  const iniciarEdicion = (id) => {
    setEventoEditando(listaEventos.find((evento) => evento.id === id) || null);
    document.getElementById('agregar-evento')?.scrollIntoView({ behavior: 'smooth' });
  };
  const guardarEdicion = async (editado) => {
    await actualizarEvento(editado);
    setEventoEditando(null);
  };

  const alternarRecordatorio = (id) => {
    const nuevos = recordatorios.includes(id)
      ? recordatorios.filter((r) => r !== id)
      : [...recordatorios, id];
    setRecordatorios(nuevos);
    guardarRecordatorios(usuario, nuevos);
  };

  // sin sesión no se pasa el toggle: no hay campanita ni "Mis recordatorios"
  const toggle = logueado ? alternarRecordatorio : undefined;

  // solo eventos con la campanita activa que aún no suceden; los más cercanos primero (los que no tienen fecha quedan al final)
  const proximos = listaEventos
    .filter((evento) => recordatorios.includes(evento.id) && esProximo(evento))
    .sort((a, b) => (a.fecha || '9999-12-31').localeCompare(b.fecha || '9999-12-31'));

  return (
    <>
      <Seo
        titulo="Eventos y fiestas"
        descripcion="Galería de eventos de Nevula: revisa fechas, lugares, horarios y line-up de nuestras fiestas de música electrónica en Santiago."
        ruta="/eventos"
      />
      {/* Cómo trabajamos */}
      <Caluga Component="section" id="trabajamos" className="como-trabajamos">
        <Caluga className="como-trabajamos-caja">
          <Text variant="h2" className="como-trabajamos-titulo">{titulo}</Text>
          <Text variant="p" className="como-trabajamos-parrafo">{parrafo}</Text>
          <Text variant="p" className="como-trabajamos-intro">{introPasos}</Text>
          {/* Component="ol" hace que sea una lista numerada */}
          <List Component="ol" className="como-trabajamos-pasos">
            {pasos.map((paso) => (
              <ListItem key={paso.id} className="como-trabajamos-paso">
                <Text variant="strong">{paso.titulo}</Text> — {paso.descripcion}
              </ListItem>
            ))}
          </List>
        </Caluga>
      </Caluga>

      {/* Galería de eventos */}
      <Caluga Component="section" id="fotos" className="galeria-eventos">
        <Text variant="h1" className="h2 galeria-eventos-titulo">Galería de eventos</Text>

        {cargando && listaEventos.length === 0 && (
          <Caluga className="galeria-eventos-estado" role="status" aria-live="polite">
            <Spinner animation="border" className="galeria-eventos-spinner" />
            <Text variant="p" className="galeria-eventos-estado-titulo">Cargando eventos…</Text>
            <Text variant="p" className="galeria-eventos-estado-detalle">
              Si el servidor estaba en reposo, esto puede tardar hasta 1 minuto la primera vez.
            </Text>
          </Caluga>
        )}

        {!cargando && error && listaEventos.length === 0 && (
          <Caluga className="galeria-eventos-estado galeria-eventos-error" role="alert">
            <Text variant="p" className="galeria-eventos-estado-titulo">
              No se pudo conectar con el servidor
            </Text>
            <Text variant="p" className="galeria-eventos-estado-detalle">{error}</Text>
            <Button type="button" className="galeria-eventos-reintentar" onClick={recargar}>
              Reintentar
            </Button>
          </Caluga>
        )}

        {!cargando && !error && listaEventos.length === 0 && (
          <Caluga className="galeria-eventos-estado">
            <Text variant="p" className="galeria-eventos-estado-detalle">
              Aún no hay eventos publicados.
            </Text>
          </Caluga>
        )}

        {listaEventos.length > 0 && (
          <>
            {error && (
              <Caluga className="galeria-eventos-aviso" role="status">
                <Text variant="p" className="galeria-eventos-aviso-texto">
                  Mostrando eventos guardados. No se pudo actualizar desde el servidor.
                </Text>
                <Button type="button" className="galeria-eventos-reintentar" onClick={recargar}>
                  Reintentar
                </Button>
              </Caluga>
            )}
            <Caluga className="galeria-eventos-grid">
              {listaEventos.map((evento) => (
                <TarjetaEvento
                  key={evento.id}
                  {...evento}
                  recordatorioActivo={recordatorios.includes(evento.id)}
                  onToggleRecordatorio={toggle}
                  onEditar={admin ? iniciarEdicion : undefined}
                  onEliminar={admin ? eliminarEvento : undefined}
                />
              ))}
            </Caluga>
          </>
        )}

        {/* Mis recordatorios: solo con sesión iniciada */}
        {toggle && (
          <Caluga id="recordatorios" className="mis-recordatorios">
            <Text variant="h3" className="mis-recordatorios-titulo">Mis recordatorios</Text>

            {proximos.length > 0 ? (
              <Caluga className="galeria-eventos-grid">
                {proximos.map((evento) => (
                  <TarjetaEvento
                    key={evento.id}
                    {...evento}
                    recordatorioActivo
                    onToggleRecordatorio={toggle}
                  />
                ))}
              </Caluga>
            ) : (
              <Text variant="p" className="mis-recordatorios-vacio">
                Aún no tienes recordatorios. Toca la campanita de un evento próximo para agregarlo aquí.
              </Text>
            )}
          </Caluga>
        )}
      </Caluga>

      {/* El formulario es solo para la cuenta admin */}
      {admin && (
        <FormularioEvento
          key={eventoEditando ? eventoEditando.id : 'nuevo'}
          onAgregar={agregarEvento}
          eventoEditando={eventoEditando}
          onGuardar={guardarEdicion}
          onCancelar={() => setEventoEditando(null)}
        />
      )}
    </>
  );
}

export default Eventos;
