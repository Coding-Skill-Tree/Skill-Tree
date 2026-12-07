import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

function productionSecurityMeta() {
  return {
    name: 'production-security-meta',
    transformIndexHtml(html, context) {
      if (context.server) return html
      const policy = "default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style; img-src 'self' data: blob: https://*.googleusercontent.com; font-src 'self' data:; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/"
      return html.replace('</head>', `  <meta http-equiv="Content-Security-Policy" content="${policy}" />\n  </head>`)
    },
  }
}

// 介紹頁是獨立入口（自己載入 reset.css 等全域樣式），不放進 SPA，避免樣式影響其他頁面。
// 開發時把短網址 /skilltree 對應到該入口頁，網址列維持 /skilltree。
function shortRoutes() {
  const routes = { '/skilltree': '/src/page/member/introduce/index-intro.html' }
  return {
    name: 'short-routes',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [path, query = ''] = (req.url || '').split('?')
        const target = routes[path.replace(/\/+$/, '')]
        if (target) req.url = query ? `${target}?${query}` : target
        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), productionSecurityMeta(), shortRoutes()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: false,
      },
    },
  },
})
