import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { editions, portfolioDomain } from './src/editions.js'
import routing from './vercel.json'

// Use the production host rules in both dev and preview, including the default.
function routeEdition(server) {
  server.middlewares.use((req, res, next) => {
    const host = req.headers.host?.split(':')[0]
    if (req.url.split('?')[0] === '/') {
      const rule = routing.rewrites.find(r => !r.has || r.has[0].value === host)
      req.url = rule.destination + req.url.slice(1)
      if (rule.has) res.setHeader('X-Robots-Tag', 'noindex')
    }
    next()
  })
}

export default defineConfig({
  appType: 'mpa',
  plugins: [react(), {
    name: 'portfolio-editions',
    configureServer: routeEdition,
    configurePreviewServer: routeEdition,
    transformIndexHtml(_, ctx) {
      if (!ctx.path.endsWith('/index.html')) return
      return [
        {tag: 'link', attrs: {rel: 'canonical', href: 'https://' + portfolioDomain + '/'}},
        {tag: 'link', attrs: {rel: 'icon', href: '/favicon.png'}},
        {tag: 'meta', attrs: {name: 'description', content: 'Ammar Al-sayari, software developer in Jeddah, Saudi Arabia. Explore my projects, experience and education, or get in touch.'}},
      ]
    },
  }],
  build: {
    rollupOptions: {
      input: ['editions/chapters.html', ...editions.map(e => 'editions/' + e.id + '/index.html')],
    },
  },
})
