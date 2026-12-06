import { Spinner } from 'react-bootstrap';
import { Caluga } from '../atoms/Caluga';
import Text from '../atoms/Text';
import '../../styles/components/molecules/AvisoEstado.css';

// Tarjeta centrada para avisar el estado de una carga, con el estilo oscuro del sitio.
// - tipo "cargando": spinner + mensaje (role="status")
// - tipo "error": mensaje en rojo (role="alert")
// - children: botón de acción opcional (ej. "Reintentar")
export function AvisoEstado({ tipo = 'cargando', mensaje, children }) {
  const esError = tipo === 'error';
  return (
    <Caluga
      className={`aviso-estado${esError ? ' aviso-estado-error' : ''}`}
      role={esError ? 'alert' : 'status'}
      aria-live={esError ? undefined : 'polite'}
    >
      {!esError && <Spinner animation="border" className="aviso-estado-spinner" />}
      <Text variant="p" className="aviso-estado-texto">{mensaje}</Text>
      {children}
    </Caluga>
  );
}
