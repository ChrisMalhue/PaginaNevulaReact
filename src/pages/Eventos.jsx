import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Caluga } from '../components/atoms/Caluga';
import Text from '../components/atoms/Text';
import { Seo } from '../components/atoms/Seo';
import Button from '../components/atoms/Button';
import { List } from '../components/atoms/List';
import { ListItem } from '../components/atoms/ListItem';
import { TarjetaEvento } from '../components/molecules/TarjetaEvento';
import { AvisoEstado } from '../components/molecules/AvisoEstado';
import { FormularioEvento } from '../components/organisms/FormularioEvento';
import { comoTrabajamos } from '../data/comoTrabajamos';
import { useEventos } from '../context/EventosContext';
import { estaLogueado, esAdmin } from '../logic/sesion';
import { esProximo } from '../logic/fechasEventos';
import { describirError } from '../logic/errores';
import {
  obtenerOCrearListaRecordatorios,
  obtenerRecordatoriosEventoApi,
  agregarRecordatorioEventoApi,
  eliminarRecordatorioEventoApi,
} from '../api/recordatorios';
import '../styles/pages/Eventos.css';

const { titulo, parrafo, introPasos, pasos } = comoTrabajamos;

function Eventos() {
  const logueado = estaLogueado();

  // la lista vive en el context para que la página de detalle vea los mismos eventos
  const { eventos: listaEventos, cargando, error: errorCarga, recargar, agregarEvento, eliminarEvento: quitarEvento, actualizarEvento } = useEventos();
  // errores de acciones (eliminar, recordatorios) para mostrarlos en pantalla en vez de fallar en silencio
  const [errorAccion, setErrorAccion] = useState(null);
  // evento que el admin está editando en el formulario (null = el formulario agrega uno nuevo)
  const [eventoEditando, setEventoEditando] = useState(null);

  // mapa { [eventoId]: recordatorioEventoId } sincronizado con /api/recordatorios-evento
  const [recordatoriosMap, setRecordatoriosMap] = useState({});
  const [recordatorioListaId, setRecordatorioListaId] = useState(null);
  const [alternandoId, setAlternandoId] = useState(null);

  useEffect(() => {
    if (!logueado) {
      setRecordatoriosMap({});
      setRecordatorioListaId(null);
      return;
    }

    const controller = new AbortController();

    Promise.all([
      obtenerOCrearListaRecordatorios(controller.signal),
      obtenerRecordatoriosEventoApi(controller.signal),
    ])
      .then(([lista, items]) => {
        if (lista?.id) setRecordatorioListaId(lista.id);
        const mapa = {};
        items.forEach((item) => {
          const evId = item?.evento?.id;
          if (evId != null && item?.id != null) {
            mapa[evId] = item.id;
          }
        });
        setRecordatoriosMap(mapa);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setErrorAccion(describirError(err, 'cargar tus recordatorios'));
      });

    return () => controller.abort();
  }, [logueado]);

  // al volver desde el detalle (/eventos#fotos) el router no baja solo hasta la sección
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  // solo el admin puede borrar eventos
  const admin = esAdmin();
  const eliminarEvento = async (id) => {
    setErrorAccion(null);
    try {
      await quitarEvento(id);
      // Si justo se estaba editando el evento que se borró, se cierra la edición
      if (eventoEditando?.id === id) setEventoEditando(null);
    } catch (err) {
      setErrorAccion(describirError(err, 'eliminar el evento'));
    }
  };

  // editar: el formulario de abajo se carga con el evento elegido (solo admin)
  const iniciarEdicion = (id) => {
    setEventoEditando(listaEventos.find((evento) => evento.id === id) || null);
    document.getElementById('agregar-evento')?.scrollIntoView({ behavior: 'smooth' });
  };
  // si falla, el error sube al formulario, que lo muestra junto a los campos
  const guardarEdicion = async (editado) => {
    await actualizarEvento(editado);
    setEventoEditando(null);
  };

  const alternarRecordatorio = async (eventoId) => {
    if (!logueado || alternandoId !== null) return;

    setErrorAccion(null);
    const recordatorioEventoId = recordatoriosMap[eventoId];
    setAlternandoId(eventoId);

    try {
      if (recordatorioEventoId) {
        await eliminarRecordatorioEventoApi(recordatorioEventoId);
        setRecordatoriosMap((prev) => {
          const copia = { ...prev };
          delete copia[eventoId];
          return copia;
        });
      } else {
        let listaId = recordatorioListaId;
        if (!listaId) {
          const lista = await obtenerOCrearListaRecordatorios();
          listaId = lista?.id;
          if (listaId) setRecordatorioListaId(listaId);
        }
        if (!listaId) return;

        const creado = await agregarRecordatorioEventoApi(listaId, eventoId);
        if (creado?.id != null) {
          setRecordatoriosMap((prev) => ({ ...prev, [eventoId]: creado.id }));
        }
      }
    } catch (err) {
      // el estado visual no cambia (sigue igual que el back) y se avisa al usuario
      setErrorAccion(describirError(err, 'actualizar el recordatorio'));
    } finally {
      setAlternandoId(null);
    }
  };

  // sin sesión no se pasa el toggle: no hay campanita ni "Mis recordatorios"
  const toggle = logueado ? alternarRecordatorio : undefined;

  // solo eventos con la campanita activa que aún no suceden; los más cercanos primero (los que no tienen fecha quedan al final)
  const proximos = listaEventos
    .filter((evento) => Boolean(recordatoriosMap[evento.id]) && esProximo(evento))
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

        {/* estados visibles: cargando, error al cargar y error de acciones */}
        {cargando && listaEventos.length === 0 && (
          <AvisoEstado mensaje="Cargando eventos… Si el servidor estaba en reposo, puede tardar unos segundos." />
        )}
        {errorCarga && (
          <AvisoEstado tipo="error" mensaje={errorCarga}>
            <Button type="button" variant="outline-light" size="sm" onClick={recargar}>Reintentar</Button>
          </AvisoEstado>
        )}
        {errorAccion && (
          <AvisoEstado tipo="error" mensaje={errorAccion}>
            <Button type="button" variant="outline-light" size="sm" onClick={() => setErrorAccion(null)}>Cerrar</Button>
          </AvisoEstado>
        )}
        {!cargando && !errorCarga && listaEventos.length === 0 && (
          <Text variant="p" className="mis-recordatorios-vacio">Aún no hay eventos publicados.</Text>
        )}
        <Caluga className="galeria-eventos-grid">
          {listaEventos.map((evento) => (
            <TarjetaEvento
              key={evento.id}
              {...evento}
              recordatorioActivo={Boolean(recordatoriosMap[evento.id])}
              onToggleRecordatorio={toggle}
              onEditar={admin ? iniciarEdicion : undefined}
              onEliminar={admin ? eliminarEvento : undefined}
            />
          ))}
        </Caluga>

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
