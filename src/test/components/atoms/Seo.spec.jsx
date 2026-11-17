import { render } from '@testing-library/react';
import { Seo } from '../../../components/atoms/Seo';

const meta = (atributo, nombre) => document.head.querySelector(`meta[${atributo}="${nombre}"]`);

// deja el <head> como lo encontró para que los tests no se contaminen entre sí
const limpiarHead = () => {
  document.head.querySelectorAll('meta[name], meta[property], link[rel="canonical"], script[type="application/ld+json"]')
    .forEach((el) => el.remove());
  document.title = '';
};

describe('Seo (atom)', () => {
  beforeEach(limpiarHead);
  afterEach(limpiarHead);

  it('no dibuja nada en la página', () => {
    const { container } = render(<Seo titulo="Eventos" descripcion="Descripción" />);
    expect(container.innerHTML).toBe('');
  });

  it('pone el título con el nombre del sitio y la descripción', () => {
    render(<Seo titulo="Eventos y fiestas" descripcion="Nuestros eventos" />);
    expect(document.title).toBe('Eventos y fiestas | Nevula');
    expect(meta('name', 'description').getAttribute('content')).toBe('Nuestros eventos');
    expect(meta('property', 'og:title').getAttribute('content')).toBe('Eventos y fiestas | Nevula');
    expect(meta('property', 'og:description').getAttribute('content')).toBe('Nuestros eventos');
  });

  it('sin título usa el de la portada', () => {
    render(<Seo descripcion="Portada" />);
    expect(document.title).toBe('Nevula | DJs de música electrónica en Chile');
  });

  it('actualiza la descripción que ya existía en index.html en vez de duplicarla', () => {
    const vieja = document.createElement('meta');
    vieja.setAttribute('name', 'description');
    vieja.setAttribute('content', 'la de index.html');
    document.head.appendChild(vieja);

    render(<Seo titulo="Eventos" descripcion="La de la página" />);
    const todas = document.head.querySelectorAll('meta[name="description"]');
    expect(todas.length).toBe(1);
    expect(todas[0].getAttribute('content')).toBe('La de la página');
  });

  it('pide indexar la página, o no indexarla con noindex', () => {
    const { unmount } = render(<Seo titulo="Eventos" descripcion="d" />);
    expect(meta('name', 'robots').getAttribute('content')).toBe('index, follow');
    unmount();

    render(<Seo titulo="Mi cuenta" descripcion="d" noindex />);
    expect(meta('name', 'robots').getAttribute('content')).toBe('noindex, nofollow');
  });

  it('no escribe canonical ni og:url cuando no se conoce el dominio del sitio', () => {
    render(<Seo titulo="Eventos" descripcion="d" ruta="/eventos" />);
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(meta('property', 'og:url')).toBeNull();
  });

  it('usa una imagen completa tal cual para og:image', () => {
    render(<Seo titulo="Evento" descripcion="d" imagen="https://imagenes.test/afiche.jpg" />);
    expect(meta('property', 'og:image').getAttribute('content')).toBe('https://imagenes.test/afiche.jpg');
    expect(meta('name', 'twitter:image').getAttribute('content')).toBe('https://imagenes.test/afiche.jpg');
  });

  it('agrega los datos estructurados y los quita al salir de la página', () => {
    const datos = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Nevula' };
    const { unmount } = render(<Seo titulo="Inicio" descripcion="d" jsonLd={datos} />);
    const scripts = document.head.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts.length).toBe(1);
    expect(JSON.parse(scripts[0].textContent)).toEqual(datos);

    unmount();
    expect(document.head.querySelectorAll('script[type="application/ld+json"]').length).toBe(0);
  });

  it('al cambiar de página (props nuevas) reemplaza el título y no deja datos estructurados viejos', () => {
    const { rerender } = render(<Seo titulo="Inicio" descripcion="uno" jsonLd={{ '@type': 'WebSite' }} />);
    rerender(<Seo titulo="Eventos" descripcion="dos" />);
    expect(document.title).toBe('Eventos | Nevula');
    expect(meta('name', 'description').getAttribute('content')).toBe('dos');
    expect(document.head.querySelectorAll('script[type="application/ld+json"]').length).toBe(0);
  });
});
