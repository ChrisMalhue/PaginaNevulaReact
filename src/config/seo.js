/* global __SITE_URL__ */
// valores de SEO compartidos por todo el sitio

export const NOMBRE_SITIO = 'Nevula';
export const TITULO_INICIO = 'Nevula | DJs de música electrónica en Chile';
export const DESCRIPCION_INICIO =
  'Nevula es un grupo emergente chileno de DJs de música electrónica. Fiestas y sets a tu medida para cumpleaños, matrimonios y eventos corporativos.';
export const IMAGEN_COMPARTIR = '/og-image.jpg';

export const REDES = {
  instagram: 'https://www.instagram.com/nevula.scl/',
  youtube: 'https://www.youtube.com/channel/UCa-jOKgfq2FLccvHXteRdpQ',
};

// Dirección pública del sitio. La inyecta Vite en el build (ver vite.config.js).
// Si no se conoce queda vacía y simplemente no se generan las URLs absolutas.
export const SITE_URL = typeof __SITE_URL__ !== 'undefined' ? __SITE_URL__ : '';
