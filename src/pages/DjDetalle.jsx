import { useEffect } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { Caluga } from '../components/atoms/Caluga';
import Text from '../components/atoms/Text';
import Button from '../components/atoms/Button';
import { Seo } from '../components/atoms/Seo';
import { TarjetaEvento } from '../components/molecules/TarjetaEvento';
import { AvisoEstado } from '../components/molecules/AvisoEstado';
import { PaginaError } from '../components/organisms/PaginaError';
import { useEventos } from '../context/EventosContext';
import { buscarDj } from '../logic/djs';
import { jsonLdDj } from '../logic/seo';
import '../styles/pages/DjDetalle.css';

const VOLVER = '/eventos#fotos';

// Eventos en los que participó un DJ (se llega desde el line-up de un evento)
function DjDetalle() {
  const { slug } = useParams();
  const { eventos, cargando, error, recargar } = useEventos();
  const dj = buscarDj(eventos, slug);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  // al entrar directo por URL, los eventos aún están llegando del back
  if (!dj && cargando) {
    return (
      <Caluga Component="section" className="dj-detalle" data-bs-theme="dark">
        <Caluga className="dj-detalle-contenido">
          <AvisoEstado mensaje="Cargando eventos del DJ… Si el servidor estaba en reposo, puede tardar unos segundos." />
        </Caluga>
      </Caluga>
    );
  }

  if (!dj && error) {
    return (
      <Caluga Component="section" className="dj-detalle" data-bs-theme="dark">
        <Seo titulo="Error al cargar el DJ" descripcion="No se pudo cargar la información del DJ." noindex />
        <Caluga className="dj-detalle-contenido">
          <AvisoEstado tipo="error" mensaje={error}>
            <Button type="button" variant="outline-light" size="sm" onClick={recargar}>Reintentar</Button>
          </AvisoEstado>
          <RouterLink to={VOLVER} className="dj-detalle-volver">← Volver a la galería</RouterLink>
        </Caluga>
      </Caluga>
    );
  }

  if (!dj) {
    return (
      <PaginaError
        codigo="404"
        titulo="DJ no encontrado"
        mensaje="No encontramos a este DJ en el line-up de ningún evento. Revisa el enlace o vuelve a la galería."
      />
    );
  }

  const { nombre, eventos: suyos } = dj;
  const cantidad = suyos.length;
  const resumen = `${cantidad} ${cantidad === 1 ? 'evento' : 'eventos'} de Nevula con ${nombre} en el line-up.`;

  return (
    <Caluga Component="section" className="dj-detalle" data-bs-theme="dark">
      <Seo
        titulo={`${nombre}: eventos en los que participó`}
        descripcion={`${resumen} Revisa fechas y lugares.`}
        ruta={`/djs/${slug}`}
        jsonLd={jsonLdDj(nombre, suyos)}
      />
      <Caluga className="dj-detalle-contenido">
        <RouterLink to={VOLVER} className="dj-detalle-volver">← Volver a la galería</RouterLink>
        <Text variant="h1" className="dj-detalle-titulo">{nombre}</Text>
        <Text variant="p" className="dj-detalle-resumen">
          {cantidad === 1 ? 'Participó en 1 evento de Nevula' : `Participó en ${cantidad} eventos de Nevula`}
        </Text>
        <Caluga className="dj-detalle-grid">
          {suyos.map((evento) => (
            <TarjetaEvento key={evento.id} {...evento} />
          ))}
        </Caluga>
      </Caluga>
    </Caluga>
  );
}

export default DjDetalle;
