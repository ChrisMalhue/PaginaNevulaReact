import { useEffect } from 'react';
import { TITULO_INICIO, IMAGEN_COMPARTIR } from '../../config/seo';
import { armarTitulo, urlAbsoluta } from '../../logic/seo';

// busca la etiqueta en <head> y la actualiza; si no existe la crea (así no se duplican las de index.html)
function fijarMeta(atributo, nombre, contenido) {
  let etiqueta = document.head.querySelector(`meta[${atributo}="${nombre}"]`);
  if (!etiqueta) {
    etiqueta = document.createElement('meta');
    etiqueta.setAttribute(atributo, nombre);
    document.head.appendChild(etiqueta);
  }
  etiqueta.setAttribute('content', contenido);
}

function fijarCanonical(href) {
  let enlace = document.head.querySelector('link[rel="canonical"]');
  if (!enlace) {
    enlace = document.createElement('link');
    enlace.setAttribute('rel', 'canonical');
    document.head.appendChild(enlace);
  }
  enlace.setAttribute('href', href);
}

// Pone el título, la descripción y las vistas previas de cada página. No dibuja nada.
// - ruta: la ruta de la página ("/eventos"); con ella se arma el canonical
// - imagen: ruta de una imagen para compartir (por defecto, la foto de Nevula)
// - noindex: pide a Google que no muestre la página en los resultados
// - jsonLd: objeto de datos estructurados (schema.org)
export function Seo({ titulo, descripcion, ruta, imagen = IMAGEN_COMPARTIR, noindex = false, jsonLd }) {
  const tituloCompleto = armarTitulo(titulo, TITULO_INICIO);
  const jsonLdTexto = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    document.title = tituloCompleto;
    fijarMeta('property', 'og:title', tituloCompleto);
    fijarMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');

    if (descripcion) {
      fijarMeta('name', 'description', descripcion);
      fijarMeta('property', 'og:description', descripcion);
    }

    // las URLs absolutas solo se escriben si se conoce el dominio del sitio
    const url = ruta ? urlAbsoluta(ruta) : '';
    if (url) {
      fijarCanonical(url);
      fijarMeta('property', 'og:url', url);
    }
    const urlImagen = imagen ? urlAbsoluta(imagen) : '';
    if (urlImagen) {
      fijarMeta('property', 'og:image', urlImagen);
      fijarMeta('name', 'twitter:image', urlImagen);
    }

    let script;
    if (jsonLdTexto) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = jsonLdTexto;
      document.head.appendChild(script);
    }
    return () => script?.remove();
  }, [tituloCompleto, descripcion, ruta, imagen, noindex, jsonLdTexto]);

  return null;
}
