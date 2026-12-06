import { PaginaError } from '../components/organisms/PaginaError';

// Se muestra para cualquier URL que no exista (ruta "*" en App.jsx)
function NoEncontrado() {
  return (
    <PaginaError
      codigo="404"
      titulo="Página no encontrada"
      mensaje="La dirección que buscas no existe o fue movida. Revisa el enlace o vuelve al inicio."
    />
  );
}

export default NoEncontrado;
