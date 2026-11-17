import { useEffect } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { Caluga } from '../components/atoms/Caluga';
import Text from '../components/atoms/Text';
import { List } from '../components/atoms/List';
import { ListItem } from '../components/atoms/ListItem';
import Image from '../components/atoms/Image';
import { Seo } from '../components/atoms/Seo';
import Button from '../components/atoms/Button';
import { useEventos } from '../context/EventosContext';
import { formatearFecha } from '../logic/fechasEventos';
import { descripcionEvento } from '../logic/seo';
import '../styles/pages/EventoDetalle.css';

const VOLVER = '/eventos#fotos';

function EventoDetalle() {
  const { id } = useParams();
  const { eventos } = useEventos();
  const evento = eventos.find((e) => String(e.id) === id);

  // al navegar desde la galería el router mantiene el scroll: se vuelve arriba
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!evento) {
    return (
      <Caluga Component="section" className="evento-detalle" data-bs-theme="dark">
        <Seo titulo="Evento no encontrado" descripcion="Este evento no existe o ya no está disponible." noindex />
        <Caluga className="evento-detalle-contenido evento-detalle-vacio">
          <Text variant="h1" className="evento-detalle-titulo">Evento no encontrado</Text>
          <Text variant="p">Puede que el evento ya no exista o que el enlace sea incorrecto.</Text>
          <RouterLink to={VOLVER} className="evento-detalle-volver">← Volver a la galería</RouterLink>
        </Caluga>
      </Caluga>
    );
  }

  const { imagen, alt, local, estado, fecha, link, horaInicio, horaTermino, lineup = [], genero } = evento;
  // mismo criterio que la tarjeta: solo se compra si está programado y tiene link
  const mostrarBoton = estado === 'Programado' && link;

  return (
    <Caluga Component="section" className="evento-detalle" data-bs-theme="dark">
      <Seo
        titulo={`Evento en ${local}${fecha ? ` (${formatearFecha(fecha)})` : ''}`}
        descripcion={descripcionEvento(evento)}
        ruta={`/eventos/${id}`}
        imagen={imagen}
      />
      <Caluga className="evento-detalle-contenido">
        <RouterLink to={VOLVER} className="evento-detalle-volver">← Volver a la galería</RouterLink>

        <Caluga className="evento-detalle-caja">
          <Image src={imagen} alt={alt} className="evento-detalle-imagen" />

          <Caluga className="evento-detalle-info">
            {/* los eventos no tienen un campo "nombre": el local hace de título */}
            <Text variant="h1" className="evento-detalle-titulo">{local}</Text>

            {mostrarBoton && (
              <Button href={link} target="_blank" rel="noopener noreferrer" className="evento-detalle-comprar">
                Comprar ticket
              </Button>
            )}

            {fecha && (
              <Caluga className="evento-detalle-bloque">
                <Text variant="h2" className="evento-detalle-etiqueta">Fecha</Text>
                <Text variant="p" className="evento-detalle-valor">{formatearFecha(fecha)}</Text>
              </Caluga>
            )}

            {horaInicio && horaTermino && (
              <Caluga className="evento-detalle-bloque">
                <Text variant="h2" className="evento-detalle-etiqueta">Horario</Text>
                <Text variant="p" className="evento-detalle-valor">{horaInicio} – {horaTermino}</Text>
              </Caluga>
            )}

            {lineup.length > 0 && (
              <Caluga className="evento-detalle-bloque">
                <Text variant="h2" className="evento-detalle-etiqueta">Line-up</Text>
                <List className="evento-detalle-lineup">
                  {lineup.map((dj) => (
                    <ListItem key={dj} className="evento-detalle-dj">{dj}</ListItem>
                  ))}
                </List>
              </Caluga>
            )}

            {genero && (
              <Caluga className="evento-detalle-bloque">
                <Text variant="h2" className="evento-detalle-etiqueta">Género de música</Text>
                <Text variant="p" className="evento-detalle-valor">{genero}</Text>
              </Caluga>
            )}
          </Caluga>
        </Caluga>
      </Caluga>
    </Caluga>
  );
}

export default EventoDetalle;
