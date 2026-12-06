import { Component } from 'react';
import Button from '../atoms/Button';
import { PaginaError } from './PaginaError';

// Atrapa los errores de dibujo de React: en vez de dejar la pantalla en blanco muestra un aviso con "Reintentar".
// Debe ser una clase: React no ofrece otra forma de capturar estos errores.
export class ErrorBoundary extends Component {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  componentDidCatch(error, info) {
    console.error('Error de la aplicación:', error, info?.componentStack);
  }

  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <PaginaError
        codigo="500"
        titulo="Algo salió mal"
        mensaje="Ocurrió un error inesperado al mostrar esta página. Puedes reintentar o volver al inicio."
      >
        <Button type="button" variant="light" onClick={() => this.setState({ fallo: false })}>
          Reintentar
        </Button>
      </PaginaError>
    );
  }
}
