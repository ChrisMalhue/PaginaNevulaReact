import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Caluga } from '../atoms/Caluga';
import Image from '../atoms/Image';
import Button from '../atoms/Button';
import { FaBell, FaRegBell } from 'react-icons/fa6';
import { Modal } from 'react-bootstrap';
import { Texts } from './Texts';
import { esProximo, formatearFecha } from '../../logic/fechasEventos';
import '../../styles/components/molecules/TarjetaEvento.css';

export function TarjetaEvento({
  id,
  imagen,
  alt,
  local,
  estado,
  fecha,
  link,
  recordatorioActivo = false,
  onToggleRecordatorio,
  onEditar,
  onEliminar,
}) {
  // el botón de compra solo aparece si el evento está programado y si tiene link
  const mostrarBoton = (estado === 'Programado' || estado === 'Hoy') && link;
  // la campanita solo aparece en eventos que estén programados
  const mostrarCampana = onToggleRecordatorio && esProximo({ estado, fecha });
  const textoCampana = recordatorioActivo ? 'Quitar recordatorio' : 'Recordarme este evento';

  // eliminar y editar aparecen cuando quien mira es admin
  // el cuadro de confirmación se muestra al medio de la pantalla
  const [confirmando, setConfirmando] = useState(false);
  const confirmarEliminar = () => {
    setConfirmando(false);
    onEliminar(id);
  };

  const datos = [
    { text: `Local: ${local}`, variant: 'p', className: 'evento-dato' },
    { text: `Estado: ${estado}`, variant: 'p', className: 'evento-dato' },
  ];
  if (fecha) {
    datos.push({ text: `Fecha: ${formatearFecha(fecha)}`, variant: 'p', className: 'evento-dato' });
  }
  if (mostrarCampana && recordatorioActivo) {
    datos.push({ text: 'Recordatorio activado', variant: 'p', className: 'evento-recordatorio-texto' });
  }

  return (
    <Caluga className="evento-tarjeta">
      {mostrarCampana && (
        <Button
          type="button"
          className={`evento-recordatorio${recordatorioActivo ? ' activo' : ''}`}
          onClick={() => onToggleRecordatorio(id)}
          aria-pressed={recordatorioActivo}
          aria-label={textoCampana}
          title={textoCampana}
        >
          {recordatorioActivo ? <FaBell /> : <FaRegBell />}
        </Button>
      )}
      <Image src={imagen} alt={alt} className="evento-imagen" loading="lazy" />
      <Texts items={datos} />
      {/* el detalle completo (horario, line-up, género) vive en su propia página */}
      <RouterLink
        to={`/eventos/${id}`}
        className="btn btn-outline-light btn-sm evento-detalle-boton"
        aria-label={`Ver detalles del evento en ${local}`}
      >
        Ver detalles
      </RouterLink>
      {mostrarBoton && (
        <Button href={link} target="_blank" rel="noopener noreferrer" className="evento-boton">
          Comprar ticket
        </Button>
      )}
      {(onEditar || onEliminar) && (
        <Caluga className="evento-acciones">
          {onEditar && (
            <Button
              type="button"
              variant="outline-light"
              size="sm"
              className="evento-editar-boton"
              onClick={() => onEditar(id)}
              aria-label={`Editar evento ${local}`}
            >
              Editar evento
            </Button>
          )}
          {onEliminar && (
            <Button
              type="button"
              variant="outline-danger"
              size="sm"
              className="evento-eliminar-boton"
              onClick={() => setConfirmando(true)}
              aria-label={`Eliminar evento ${local}`}
            >
              Eliminar evento
            </Button>
          )}
        </Caluga>
      )}

      {onEliminar && (
        <Modal show={confirmando} onHide={() => setConfirmando(false)} centered data-bs-theme="dark">
          <Modal.Header closeButton>
            <Modal.Title>Eliminar evento</Modal.Title>
          </Modal.Header>
          <Modal.Body>¿Seguro que quieres eliminar el evento en {local}?</Modal.Body>
          <Modal.Footer>
            <Button type="button" variant="outline-light" onClick={() => setConfirmando(false)}>
              Cancelar
            </Button>
            <Button type="button" variant="danger" onClick={confirmarEliminar}>
              Eliminar
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </Caluga>
  );
}