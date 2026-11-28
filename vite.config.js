import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// páginas públicas que van al sitemap (/login queda fuera a propósito)
const RUTAS_SITEMAP = ['/', '/eventos', '/faqcotiza']

// Dirección pública del sitio, sin "/" final. Se usa en canonical, sitemap y vistas previas.
// 1) VITE_SITE_URL si está definida (recomendado, ver .env.example)
// 2) el dominio de producción que Vercel entrega durante el build
function obtenerSiteUrl(env) {
  const url = env.VITE_SITE_URL
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
  return url.trim().replace(/\/+$/, '')
}

// SEO de build: etiquetas absolutas en index.html, robots.txt y sitemap.xml
function seoPlugin(siteUrl) {
  return {
    name: 'nevula-seo',
    buildStart() {
      if (!siteUrl) {
        this.warn('VITE_SITE_URL no está definida: se omiten canonical, og:url, og:image y sitemap.xml. Mira .env.example.')
      }
    },
    transformIndexHtml() {
      if (!siteUrl) return
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: `${siteUrl}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:url', content: `${siteUrl}/` }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image', content: `${siteUrl}/og-image.jpg` }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'twitter:image', content: `${siteUrl}/og-image.jpg` }, injectTo: 'head' },
      ]
    },
    generateBundle() {
      const robots = ['User-agent: *', 'Allow: /']
      if (siteUrl) robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`)
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots.join('\n') + '\n' })

      if (siteUrl) {
        const urls = RUTAS_SITEMAP.map((ruta) => `  <url><loc>${siteUrl}${ruta}</loc></url>`).join('\n')
        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
        this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap })
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const siteUrl = obtenerSiteUrl(env)
  return {
    plugins: [react(), seoPlugin(siteUrl)],
    // disponible en el código como __SITE_URL__ (ver src/config/seo.js)
    define: {
      __SITE_URL__: JSON.stringify(siteUrl),
      // dirección del back (VITE_API_URL en .env), sin "/" final
      __API_URL__: JSON.stringify((env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '')),
      // API key de ImgBB (VITE_IMGBB_API_KEY en .env)
      __IMGBB_API_KEY__: JSON.stringify((env.VITE_IMGBB_API_KEY || '').trim()),
    },
  }
})
