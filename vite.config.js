import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { editions } from './src/editions.js'
import { portfolioHead } from './src/portfolioSeo.js'
import { addLoadingScreen } from './editions/loading/screen.js'
import routing from './vercel.json'

// Use the production host rules in both dev and preview, including the default.
function routeEdition(server) {
  server.middlewares.use((req, res, next) => {
    const host = req.headers.host?.split(':')[0]
    if (req.url.split('?')[0] === '/') {
      const rule = routing.rewrites.find(r => !r.has || r.has[0].value === host)
      req.url = rule.destination + req.url.slice(1)
      const policy = routing.headers.find(r => r.has[0].value === host)
      for (const {key, value} of policy?.headers ?? []) res.setHeader(key, value)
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
    transformIndexHtml(html, ctx) {
      if (!ctx.path.endsWith('/index.html')) return
      return { html: addLoadingScreen(html, ctx.path), tags: portfolioHead() }
    },
  }],
  build: {
    rollupOptions: {
      input: ['editions/chapters.html', ...editions.map(e => 'editions/' + e.id + '/index.html')],
    },
  },
})
