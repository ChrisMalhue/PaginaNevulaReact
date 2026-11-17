import { render, screen } from '@testing-library/react';
import Home from '../../pages/Home';
import { beneficios } from '../../data/beneficios';

describe('Home (page)', () => {
  it('renderiza el título de presentación', () => {
    render(<Home />);
    expect(screen.getByRole('heading', { level: 1, name: 'Nevula' })).toBeTruthy();
    expect(screen.getByText('Somos un grupo de DJ emergente chileno')).toBeTruthy();
  });

  it('renderiza el video de presentación', () => {
    const { container } = render(<Home />);
    const video = container.querySelector('video');
    expect(video).toBeTruthy();
    expect(video.querySelector('source').getAttribute('type')).toBe('video/webm');
  });

  it('renderiza una tarjeta por cada beneficio', () => {
    const { container } = render(<Home />);
    expect(screen.getByRole('heading', { name: 'Por qué elegir a Nevula' })).toBeTruthy();
    expect(container.querySelectorAll('.tarjeta').length).toBe(beneficios.length);
    expect(screen.getByText(beneficios[0].titulo)).toBeTruthy();
  });

  it('pone el título y la descripción de la portada y pide indexarla', () => {
    render(<Home />);
    expect(document.title).toBe('Nevula | DJs de música electrónica en Chile');
    expect(document.head.querySelector('meta[name="description"]').getAttribute('content')).toContain('DJs de música electrónica');
    expect(document.head.querySelector('meta[name="robots"]').getAttribute('content')).toBe('index, follow');
  });

  it('incluye los datos estructurados del sitio y del grupo', () => {
    render(<Home />);
    const script = document.head.querySelector('script[type="application/ld+json"]');
    const tipos = JSON.parse(script.textContent)['@graph'].map((nodo) => nodo['@type']);
    expect(tipos).toEqual(['WebSite', 'MusicGroup']);
  });
});