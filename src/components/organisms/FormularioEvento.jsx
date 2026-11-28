import { useContext, useEffect, useRef, useState } from 'react';
import { Form } from 'react-bootstrap';
import { Caluga } from '../atoms/Caluga';
import Text from '../atoms/Text';
import Button from '../atoms/Button';
import { CampoFormulario } from '../molecules/CampoFormulario';
import { EventosContext } from '../../context/EventosContext';
import { obtenerDjs, crearDjEnApi, subirImagenImgbb } from '../../api/eventos';
import { estadosEvento } from '../../data/estadosEvento';
import { valoresIniciales, validarEvento, parsearLineup } from '../../logic/validarEvento';
import { hoyISO } from '../../logic/fechasEventos';
import '../../styles/components/organisms/FormularioEvento.css';

const valoresDesdeEvento = (evento) => ({
  local: evento.local,
  estado: evento.estado,
  fecha: evento.fecha || '',
  imagen: evento.imagen,
  archivoImagen: null,
  link: evento.link || '',
  horaInicio: evento.horaInicio || '',
  horaTermino: evento.horaTermino || '',
  genero: evento.genero || '',
  lineup: (evento.lineup || []).join('\n'),
});

function mensajeErrorApi(error) {
  const campos = error?.detalle?.campos;
  if (campos && typeof campos === 'object') {
    const lista = Object.values(campos).filter(Boolean);
    if (lista.length > 0) return lista.join(' ');
  }
  return error?.message || 'No se pudo guardar el evento en el servidor.';
}

export function FormularioEvento({ onAgregar, eventoEditando, onGuardar, onCancelar }) {
  const contextoEventos = useContext(EventosContext);
  const modoApi = Boolean(contextoEventos?.cargarDesdeApi);

  const editando = Boolean(eventoEditando);
  const [valores, setValores] = useState(() =>
    editando ? valoresDesdeEvento(eventoEditando) : valoresIniciales
  );
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [errorServidor, setErrorServidor] = useState(null);

  // Estado para lista de DJs desde Neon y alta rápida dentro del mismo div
  const [djsDisponibles, setDjsDisponibles] = useState([]);
  const [cargandoDjs, setCargandoDjs] = useState(false);
  const [nuevoDj, setNuevoDj] = useState('');
  const [creandoDj, setCreandoDj] = useState(false);
  const [errorDj, setErrorDj] = useState(null);

  // Ref y estados para adjuntar imagen y previsualizarla antes de subir a ImgBB
  const inputArchivoRef = useRef(null);
  const [vistaPrevia, setVistaPrevia] = useState(() =>
    editando ? eventoEditando.imagen : ''
  );
  const [subiendoImagen, setSubiendoImagen] = useState(false);

  useEffect(() => {
    if (!valores.archivoImagen) return undefined;
    const urlTemporal = URL.createObjectURL(valores.archivoImagen);
    setVistaPrevia(urlTemporal);
    return () => URL.revokeObjectURL(urlTemporal);
  }, [valores.archivoImagen]);

  useEffect(() => {
    if (!modoApi) return;
    const controlador = new AbortController();
    setCargandoDjs(true);
    obtenerDjs(controlador.signal)
      .then((lista) => setDjsDisponibles(lista))
      .catch((err) => {
        if (err.name !== 'AbortError') setDjsDisponibles([]);
      })
      .finally(() => {
        if (!controlador.signal.aborted) setCargandoDjs(false);
      });
    return () => controlador.abort();
  }, [modoApi]);

  const esProgramado = valores.estado === 'Programado';
  const admiteLink = esProgramado || valores.estado === 'Hoy';
  const lineupSeleccionado = parsearLineup(valores.lineup);

  const manejarArchivo = (e) => {
    const archivo = e.target.files?.[0] || null;
    setValores((prev) => ({ ...prev, archivoImagen: archivo }));
    setErrorServidor(null);
    if (!archivo && !editando) {
      setVistaPrevia('');
    }
    if (errores.imagen) {
      setErrores((prev) => ({ ...prev, imagen: undefined }));
    }
  };

  const actualizarLineup = (nuevaLista) => {
    setValores((prev) => ({ ...prev, lineup: nuevaLista.join('\n') }));
    if (errores.lineup) {
      setErrores((prev) => ({ ...prev, lineup: undefined }));
    }
  };

  const toggleDjEnLineup = (nombreDj) => {
    const existe = lineupSeleccionado.some(
      (n) => n.toLowerCase() === nombreDj.trim().toLowerCase()
    );
    if (existe) {
      actualizarLineup(
        lineupSeleccionado.filter((n) => n.toLowerCase() !== nombreDj.trim().toLowerCase())
      );
    } else {
      actualizarLineup([...lineupSeleccionado, nombreDj.trim()]);
    }
  };

  const moverDj = (indice, direccion) => {
    const destino = indice + direccion;
    if (destino < 0 || destino >= lineupSeleccionado.length) return;
    const copia = [...lineupSeleccionado];
    [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
    actualizarLineup(copia);
  };

  const manejarAgregarNuevoDj = async () => {
    const limpio = nuevoDj.trim();
    if (!limpio || creandoDj) return;
    setErrorDj(null);

    const yaEnCatalogo = djsDisponibles.find(
      (d) => d.nombre.trim().toLowerCase() === limpio.toLowerCase()
    );

    if (yaEnCatalogo) {
      if (!lineupSeleccionado.some((n) => n.toLowerCase() === limpio.toLowerCase())) {
        actualizarLineup([...lineupSeleccionado, yaEnCatalogo.nombre]);
      }
      setNuevoDj('');
      return;
    }

    if (!modoApi) {
      if (!lineupSeleccionado.some((n) => n.toLowerCase() === limpio.toLowerCase())) {
        actualizarLineup([...lineupSeleccionado, limpio]);
      }
      setNuevoDj('');
      return;
    }

    setCreandoDj(true);
    try {
      const creado = await crearDjEnApi(limpio);
      setDjsDisponibles((prev) =>
        [...prev, creado].sort((a, b) => a.nombre.localeCompare(b.nombre))
      );
      if (!lineupSeleccionado.some((n) => n.toLowerCase() === creado.nombre.toLowerCase())) {
        actualizarLineup([...lineupSeleccionado, creado.nombre]);
      }
      setNuevoDj('');
    } catch (err) {
      setErrorDj(
        err?.estado === 409
          ? 'Ese DJ ya existe en la lista.'
          : err?.message || 'No se pudo guardar el DJ.'
      );
    } finally {
      setCreandoDj(false);
    }
  };

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setValores((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'estado' && value === 'Hoy' && !prev.fecha ? { fecha: hoyISO() } : {}),
    }));
    setErrorServidor(null);
    if (name === 'estado') {
      setErrores({});
    } else if (errores[name]) {
      setErrores((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const agregarEvento = async (e) => {
    e.preventDefault();
    if (guardando) return;

    const nuevosErrores = validarEvento(valores, {
      imagenOriginal: eventoEditando?.imagen,
      modoApi,
    });
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      return;
    }

    const local = valores.local.trim();
    const lineup = parsearLineup(valores.lineup);
    const genero = valores.genero.trim();

    setGuardando(true);
    setErrorServidor(null);
    try {
      let urlImagenFinal = valores.imagen.trim();

      if (valores.archivoImagen) {
        if (modoApi) {
          setSubiendoImagen(true);
          try {
            urlImagenFinal = await subirImagenImgbb(valores.archivoImagen);
          } finally {
            setSubiendoImagen(false);
          }
        } else {
          urlImagenFinal = URL.createObjectURL(valores.archivoImagen);
        }
      }

      const evento = {
        id: editando ? eventoEditando.id : Date.now(),
        imagen: urlImagenFinal,
        alt: `Afiche del evento de Nevula en ${local}`,
        local,
        estado: valores.estado,
        ...(valores.fecha && { fecha: valores.fecha }),
        ...(admiteLink && valores.link.trim() && { link: valores.link.trim() }),
        ...(valores.horaInicio && { horaInicio: valores.horaInicio, horaTermino: valores.horaTermino }),
        ...(genero && { genero }),
        ...(lineup.length > 0 && { lineup }),
      };

      if (editando) {
        await onGuardar(evento);
        return;
      }

      await onAgregar(evento);
      setValores(valoresIniciales);
      setVistaPrevia('');
      if (inputArchivoRef.current) inputArchivoRef.current.value = '';
      setNuevoDj('');
      setErrores({});
    } catch (err) {
      setErrorServidor(mensajeErrorApi(err));
    } finally {
      setGuardando(false);
    }
  };

  const textoBoton = subiendoImagen
    ? 'Subiendo imagen…'
    : guardando
      ? 'Guardando…'
      : editando
        ? 'Guardar cambios'
        : 'Agregar evento';

  return (
    <Caluga Component="section" id="agregar-evento" className="seccion-evento-form" data-bs-theme="dark">
      <Caluga className="evento-form-contenido">
        <Text variant="h2" className="evento-form-titulo">{editando ? 'Editar evento' : 'Agregar evento'}</Text>

        <Caluga Component="form" className="formulario-evento" onSubmit={agregarEvento} noValidate>
          <Caluga className="evento-form-grid">
            <CampoFormulario id="evento-local" name="local" etiqueta="Local del evento" type="text"
              placeholder="Escribe aquí" value={valores.local} onChange={manejarCambio} error={errores.local} />
            <Form.Group className="mb-3" controlId="evento-estado">
              <Form.Label>Estado</Form.Label>
              <Form.Select name="estado" value={valores.estado} onChange={manejarCambio}>
                {estadosEvento.map((estado) => (
                  <option key={estado} value={estado}>{estado}</option>
                ))}
              </Form.Select>
            </Form.Group>
            <CampoFormulario
              id="evento-fecha" name="fecha" etiqueta="Fecha del evento" type="date"
              min={admiteLink ? hoyISO() : undefined} max={valores.estado === 'Hoy' ? hoyISO() : undefined} 
              value={valores.fecha} onChange={manejarCambio} error={errores.fecha}
            />
            <CampoFormulario id="evento-link" name="link" etiqueta="Link para comprar entradas" type="text"
              placeholder="Solo si está Programado o Hoy" value={valores.link} onChange={manejarCambio}
              error={errores.link} disabled={!admiteLink} />
            <CampoFormulario id="evento-hora-inicio" name="horaInicio" etiqueta="Hora de inicio" type="time"
              value={valores.horaInicio} onChange={manejarCambio} error={errores.horaInicio} />
            <CampoFormulario id="evento-hora-termino" name="horaTermino" etiqueta="Hora de término" type="time"
              value={valores.horaTermino} onChange={manejarCambio} error={errores.horaTermino} />
            <Caluga className="evento-form-ancho">
              <CampoFormulario id="evento-genero" name="genero" etiqueta="Género de música" type="text"
                placeholder="Opcional. Ej: Techno, House" value={valores.genero} onChange={manejarCambio}
                error={errores.genero} />
            </Caluga>

            {/* Mismo div ancho para Line-up: seleccionados + lista desde Neon + alta rápida de DJ */}
            <Caluga className="evento-form-ancho">
              <Form.Group className="mb-3" controlId="evento-nuevo-dj">
                <Form.Label>Line-up</Form.Label>

                <Caluga className="lineup-panel">
                  <Caluga className="lineup-bloque">
                    <span className="lineup-subtitulo">
                      Seleccionados ({lineupSeleccionado.length})
                    </span>
                    {lineupSeleccionado.length === 0 ? (
                      <p className="lineup-vacio">
                        Opcional. Selecciona DJs de la lista o añade uno nuevo abajo.
                      </p>
                    ) : (
                      <ul className="lineup-seleccionados">
                        {lineupSeleccionado.map((nombre, idx) => (
                          <li key={nombre} className="lineup-chip-activo">
                            <span className="lineup-orden">{idx + 1}.</span>
                            <span>{nombre}</span>
                            <div className="lineup-chip-controles">
                              <button
                                type="button"
                                onClick={() => moverDj(idx, -1)}
                                disabled={idx === 0}
                                aria-label={`Subir a ${nombre}`}
                                title="Subir orden"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                onClick={() => moverDj(idx, 1)}
                                disabled={idx === lineupSeleccionado.length - 1}
                                aria-label={`Bajar a ${nombre}`}
                                title="Bajar orden"
                              >
                                ↓
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleDjEnLineup(nombre)}
                                aria-label={`Quitar a ${nombre}`}
                                title="Quitar del line-up"
                              >
                                ×
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Caluga>

                  {modoApi && (
                    <Caluga className="lineup-bloque">
                      <span className="lineup-subtitulo">Artistas registrados</span>
                      {cargandoDjs ? (
                        <p className="lineup-vacio">Cargando artistas…</p>
                      ) : djsDisponibles.length === 0 ? (
                        <p className="lineup-vacio">Aún no hay DJs registrados en la base de datos.</p>
                      ) : (
                        <div className="lineup-catalogo">
                          {djsDisponibles.map((dj) => {
                            const activo = lineupSeleccionado.some(
                              (n) => n.toLowerCase() === dj.nombre.trim().toLowerCase()
                            );
                            return (
                              <button
                                key={dj.id}
                                type="button"
                                className={`lineup-chip-opcion ${activo ? 'activo' : ''}`}
                                onClick={() => toggleDjEnLineup(dj.nombre)}
                              >
                                {activo ? '✓ ' : '+ '}
                                {dj.nombre}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </Caluga>
                  )}

                  <Caluga className="lineup-nuevo">
                    <Form.Control
                      id="evento-nuevo-dj"
                      type="text"
                      placeholder="Nombre del nuevo DJ..."
                      value={nuevoDj}
                      onChange={(e) => {
                        setNuevoDj(e.target.value);
                        if (errorDj) setErrorDj(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          manejarAgregarNuevoDj();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      className="lineup-boton-agregar"
                      onClick={manejarAgregarNuevoDj}
                      disabled={creandoDj || !nuevoDj.trim()}
                    >
                      {creandoDj ? 'Añadiendo…' : '+ Añadir DJ'}
                    </Button>
                  </Caluga>
                  {errorDj && <div className="invalid-feedback d-block">{errorDj}</div>}
                </Caluga>

                {errores.lineup && <div className="invalid-feedback d-block">{errores.lineup}</div>}
              </Form.Group>
            </Caluga>

            {/* Adjuntar imagen con subida automática a ImgBB */}
            <Caluga className="evento-form-ancho">
              <Form.Group className="mb-3" controlId="evento-imagen">
                <Form.Label>Imagen del evento</Form.Label>
                <Form.Control
                  ref={inputArchivoRef}
                  type="file"
                  accept="image/*"
                  onChange={manejarArchivo}
                  isInvalid={Boolean(errores.imagen)}
                />
                {vistaPrevia && (
                  <div className="evento-imagen-preview">
                    <img src={vistaPrevia} alt="Vista previa del afiche" />
                  </div>
                )}
                {errores.imagen && (
                  <Form.Control.Feedback type="invalid">
                    {errores.imagen}
                  </Form.Control.Feedback>
                )}
              </Form.Group>
            </Caluga>
          </Caluga>

          {errorServidor && (
            <Caluga className="evento-form-error" role="alert">
              <Text variant="p">{errorServidor}</Text>
            </Caluga>
          )}
          <Caluga className="evento-form-acciones">
            <Button type="submit" className="evento-form-boton" disabled={guardando}>
              {textoBoton}
            </Button>
            {editando && (
              <Button type="button" className="evento-form-cancelar" onClick={onCancelar} disabled={guardando}>
                Cancelar
              </Button>
            )}
          </Caluga>
        </Caluga>
      </Caluga>
    </Caluga>
  );
}