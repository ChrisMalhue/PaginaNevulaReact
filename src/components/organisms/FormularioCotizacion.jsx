import { useEffect, useState } from 'react';
import { Modal } from 'react-bootstrap';
import { Caluga } from '../atoms/Caluga';
import Text from '../atoms/Text';
import Button from '../atoms/Button';
import { CampoFormulario } from '../molecules/CampoFormulario';
import { AvisoEstado } from '../molecules/AvisoEstado';
import { describirError } from '../../logic/errores';
import { valoresIniciales, validarCotizacion } from '../../logic/validarCotizacion';
import { estaLogueado, esAdmin } from '../../logic/sesion';
import {
  crearCotizacionApi,
  obtenerCotizacionesApi,
  eliminarCotizacionApi,
} from '../../api/cotizaciones';
import '../../styles/components/organisms/FormularioCotizacion.css';

function formatearFecha(fechaIso) {
  if (!fechaIso) return '';
  const [anio, mes, dia] = String(fechaIso).split('T')[0].split('-');
  if (!anio || !mes || !dia) return fechaIso;
  return `${dia}/${mes}/${anio}`;
}

export function FormularioCotizacion() {
  const logueado = estaLogueado();
  const admin = esAdmin();
  const puedeCotizar = logueado && !admin;

  const [valores, setValores] = useState(valoresIniciales);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [estadoEnvio, setEstadoEnvio] = useState(null); // { tipo: 'ok' | 'error', mensaje }

  const [cotizaciones, setCotizaciones] = useState([]);
  // arranca en true con sesión: así no se ve "Aún no hay cotizaciones" en el primer dibujo, antes de pedir la lista
  const [cargandoLista, setCargandoLista] = useState(() => estaLogueado());
  const [errorLista, setErrorLista] = useState(null);
  const [avisoLista, setAvisoLista] = useState(null);
  const [errorEliminar, setErrorEliminar] = useState(null);
  const [eliminandoId, setEliminandoId] = useState(null);
  // cotización que se está por eliminar: mientras no sea null se muestra el cuadro de confirmación
  const [cotizacionPorEliminar, setCotizacionPorEliminar] = useState(null);
  const [intento, setIntento] = useState(0); // sube al pulsar "Reintentar" y vuelve a pedir la lista

  useEffect(() => {
    if (!logueado) {
      setCotizaciones([]);
      return;
    }

    const controller = new AbortController();
    setCargandoLista(true);
    setErrorLista(null);

    obtenerCotizacionesApi(null, controller.signal)
      .then((lista) => setCotizaciones(lista))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setErrorLista(describirError(err, 'cargar las cotizaciones'));
      })
      // una petición cancelada (React en desarrollo ejecuta el efecto dos veces) no debe apagar el "cargando" de la siguiente
      .finally(() => {
        if (!controller.signal.aborted) setCargandoLista(false);
      });

    return () => controller.abort();
  }, [logueado, intento]);

  const manejarCambio = (e) => {
    const { name, value } = e.target;
    setValores((prev) => ({ ...prev, [name]: value }));
    if (errores[name]) setErrores((prev) => ({ ...prev, [name]: undefined }));
    if (estadoEnvio) setEstadoEnvio(null);
  };

  const recibirDatos = async (e) => {
    e.preventDefault();
    if (enviando) return;

    if (!logueado) {
      setEstadoEnvio({
        tipo: 'error',
        mensaje: 'Debes iniciar sesión con una cuenta de usuario para enviar una cotización.',
      });
      return;
    }

    if (admin) {
      setEstadoEnvio({
        tipo: 'error',
        mensaje: 'Las cuentas de administrador no pueden enviar cotizaciones.',
      });
      return;
    }

    const nuevosErrores = validarCotizacion(valores);
    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      return;
    }

    setEnviando(true);
    setEstadoEnvio(null);
    try {
      const creada = await crearCotizacionApi(valores);
      setEstadoEnvio({
        tipo: 'ok',
        mensaje: 'Recibimos tu solicitud, te contactaremos en breve.',
      });
      setValores(valoresIniciales);
      setErrores({});
      if (creada) {
        setCotizaciones((prev) => [creada, ...prev]);
      }
    } catch (err) {
      setEstadoEnvio({
        tipo: 'error',
        mensaje: err?.message || 'No se pudo enviar la cotización.',
      });
    } finally {
      setEnviando(false);
    }
  };

  const manejarEliminar = async (cotizacion) => {
    if (eliminandoId !== null) return;

    setCotizacionPorEliminar(null);
    setEliminandoId(cotizacion.id);
    setErrorEliminar(null);
    setAvisoLista(null);
    try {
      await eliminarCotizacionApi(cotizacion.id);
      setCotizaciones((prev) => prev.filter((c) => c.id !== cotizacion.id));
      setAvisoLista('La cotización fue eliminada correctamente.');
    } catch (err) {
      setErrorEliminar(describirError(err, 'eliminar la cotización'));
    } finally {
      setEliminandoId(null);
    }
  };

  const hoy = new Date().toISOString().split('T')[0];

  return (
    <Caluga Component="section" id="cotizacion" className="seccion-cotizacion" data-bs-theme="dark">
      <Caluga className="cotizacion-contenido">
        <Text variant="h2" className="cotizacion-titulo">¿Quieres cotizar?</Text>
        <Text variant="p" className="cotizacion-subtitulo">
          Déjanos tus datos y te contactamos de inmediato.
        </Text>

        {!logueado && (
          <Caluga className="cotizacion-aviso" role="status">
            <Text variant="p">
              Para enviar una cotización debes <a href="/login">iniciar sesión</a> con tu cuenta de usuario.
            </Text>
          </Caluga>
        )}

        {admin && (
          <Caluga className="cotizacion-aviso" role="status">
            <Text variant="p">
              Estás conectado como administrador. Puedes revisar las cotizaciones recibidas más abajo.
            </Text>
          </Caluga>
        )}

        {!admin && (
          <Caluga Component="form" className="cotizacion-form" onSubmit={recibirDatos} noValidate>
            <CampoFormulario id="cotizacion-nombre" name="nombre" etiqueta="Nombre" type="text"
              placeholder="Ingresa tu nombre" value={valores.nombre} onChange={manejarCambio}
              error={errores.nombre} disabled={!puedeCotizar || enviando} />
            <CampoFormulario id="cotizacion-telefono" name="telefono" etiqueta="Telefono" type="tel"
              placeholder="+56912345678" value={valores.telefono} onChange={manejarCambio}
              error={errores.telefono} disabled={!puedeCotizar || enviando} />
            <CampoFormulario id="cotizacion-fecha" name="fecha" etiqueta="Fecha del evento" type="date"
              min={hoy} value={valores.fecha} onChange={manejarCambio}
              error={errores.fecha} disabled={!puedeCotizar || enviando} />
            <CampoFormulario id="cotizacion-detalles" name="detalles" etiqueta="¿Qué necesitas para tu evento?"
              type="textarea" rows={3} placeholder="Cantidad de personas, tipo de evento..."
              value={valores.detalles} onChange={manejarCambio}
              error={errores.detalles} disabled={!puedeCotizar || enviando} />

            {estadoEnvio && (
              <Caluga
                className={estadoEnvio.tipo === 'ok' ? 'cotizacion-mensaje-ok' : 'cotizacion-mensaje-error'}
                role={estadoEnvio.tipo === 'ok' ? 'status' : 'alert'}
              >
                <Text variant="p">{estadoEnvio.mensaje}</Text>
              </Caluga>
            )}

            <Button type="submit" className="cotizacion-boton w-100" disabled={!puedeCotizar || enviando}>
              {enviando ? 'Enviando solicitud…' : 'Enviar solicitud'}
            </Button>
          </Caluga>
        )}

        {logueado && (
          <Caluga className="cotizaciones-historial">
            <Text variant="h3" className="cotizaciones-historial-titulo">
              {admin ? 'Cotizaciones recibidas' : 'Mis cotizaciones'}
            </Text>

            {cargandoLista && (
              <AvisoEstado
                mensaje={admin
                  ? 'Cargando cotizaciones… Si el servidor estaba en reposo, puede tardar unos segundos.'
                  : 'Cargando tus cotizaciones… Si el servidor estaba en reposo, puede tardar unos segundos.'}
              />
            )}

            {avisoLista && (
              <Caluga className="cotizacion-mensaje-ok" role="status">
                <Text variant="p">{avisoLista}</Text>
              </Caluga>
            )}

            {errorLista && (
              <AvisoEstado tipo="error" mensaje={errorLista}>
                <Button type="button" variant="outline-light" size="sm" onClick={() => setIntento((n) => n + 1)}>
                  Reintentar
                </Button>
              </AvisoEstado>
            )}

            {errorEliminar && (
              <AvisoEstado tipo="error" mensaje={errorEliminar}>
                <Button type="button" variant="outline-light" size="sm" onClick={() => setErrorEliminar(null)}>
                  Cerrar
                </Button>
              </AvisoEstado>
            )}

            {!cargandoLista && !errorLista && cotizaciones.length === 0 && (
              <Text variant="p" className="cotizaciones-estado">
                {admin ? 'Aún no hay cotizaciones registradas.' : 'Aún no has enviado cotizaciones.'}
              </Text>
            )}

            {cotizaciones.length > 0 && (
              <Caluga className="cotizaciones-lista">
                {cotizaciones.map((cot) => (
                  <Caluga key={cot.id} className="cotizacion-card">
                    <Caluga className="cotizacion-card-cabecera">
                      <Text variant="strong">{cot.nombre}</Text>
                      <Text variant="span" className="cotizacion-card-fecha">
                        Evento: {formatearFecha(cot.fechaEvento)}
                      </Text>
                    </Caluga>
                    <Text variant="p" className="cotizacion-card-meta">
                      Tel: {cot.telefono}
                      {admin && cot.usuario?.correo ? ` · ${cot.usuario.correo}` : ''}
                    </Text>
                    <Text variant="p" className="cotizacion-card-desc">{cot.descripcion}</Text>
                    <Button
                      type="button"
                      variant="outline-danger"
                      size="sm"
                      className="cotizacion-card-eliminar"
                      disabled={eliminandoId === cot.id}
                      onClick={() => setCotizacionPorEliminar(cot)}
                    >
                      {eliminandoId === cot.id ? 'Eliminando…' : 'Eliminar'}
                    </Button>
                  </Caluga>
                ))}
              </Caluga>
            )}
          </Caluga>
        )}
      </Caluga>

      <Modal
        show={cotizacionPorEliminar !== null}
        onHide={() => setCotizacionPorEliminar(null)}
        centered
        data-bs-theme="dark"
      >
        <Modal.Header closeButton>
          <Modal.Title>Eliminar cotización</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          ¿Seguro que quieres eliminar la cotización de {cotizacionPorEliminar?.nombre}
          {cotizacionPorEliminar?.fechaEvento ? ` (${formatearFecha(cotizacionPorEliminar.fechaEvento)})` : ''}?
          Esta acción no se puede deshacer.
        </Modal.Body>
        <Modal.Footer>
          <Button type="button" variant="outline-light" onClick={() => setCotizacionPorEliminar(null)}>
            Cancelar
          </Button>
          <Button type="button" variant="danger" onClick={() => manejarEliminar(cotizacionPorEliminar)}>
            Eliminar
          </Button>
        </Modal.Footer>
      </Modal>
    </Caluga>
  );
}