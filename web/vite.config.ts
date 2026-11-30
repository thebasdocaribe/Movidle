import fs from 'node:fs'
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Dev: serve public/<pasta>/index.html em /<pasta>/ (Sobre, Como jogar, Privacidade),
 * igual ao express.static em produção. Sem isso o Vite devolve a home (SPA fallback).
 */
function publicPages(): Plugin {
  return {
    name: 'public-pages',
    configureServer(server) {
      const publicDir = path.resolve(__dirname, 'public')
      server.middlewares.use((req, res, next) => {
        const url = (req.url || '').split('?')[0]
        const clean = url.replace(/\/+$/, '')
        if (!clean || clean.includes('.') || clean.startsWith('/api')) return next()
        const file = path.join(publicDir, clean, 'index.html')
        if (!file.startsWith(publicDir) || !fs.existsSync(file)) return next()
        if (!url.endsWith('/')) {
          res.statusCode = 301
          res.setHeader('Location', `${clean}/`)
          res.end()
          return
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(fs.readFileSync(file))
      })
    },
  }
}

export default defineConfig({
  plugins: [publicPages(), react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        timeout: 120_000,
        proxyTimeout: 120_000,
      },
    },
  },
})
