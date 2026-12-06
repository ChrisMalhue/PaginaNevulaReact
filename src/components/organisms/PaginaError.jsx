import { Link as RouterLink } from 'react-router-dom';
import { Caluga } from '../atoms/Caluga';
import Text from '../atoms/Text';
import { Seo } from '../atoms/Seo';
import '../../styles/pages/PaginaError.css';

// Pantalla de error a página completa (404, 500...). Nunca debe indexarse en Google.
// - codigo: número que se muestra grande ("404")
// - children: botones o enlaces de acción
export function PaginaError({ codigo, titulo, mensaje, children }) {
  return (
    <Caluga Component="section" className="pagina-error" data-bs-theme="dark">
      <Seo titulo={titulo} descripcion={mensaje} noindex />
      <Caluga className="pagina-error-contenido" role="alert">
        <Text variant="p" className="pagina-error-codigo" aria-hidden="true">{codigo}</Text>
        <Text variant="h1" className="pagina-error-titulo">{titulo}</Text>
        <Text variant="p" className="pagina-error-mensaje">{mensaje}</Text>
        <Caluga className="pagina-error-acciones">
          {children}
          <RouterLink to="/" className="btn btn-outline-light">Ir al inicio</RouterLink>
          <RouterLink to="/eventos#fotos" className="btn btn-outline-light">Ver eventos</RouterLink>
        </Caluga>
      </Caluga>
    </Caluga>
  );
}
