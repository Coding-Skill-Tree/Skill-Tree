import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

  function productionSecurityMeta() {
    return {
      name: 'production-security-meta',
      transformIndexHtml(html, context) {
        if (context.server) return html
        const policy = "default-src 'self'; base-uri 'self'; object-src 'none'; form-action 'self'; script-src 'self' https://accounts.google.com/gsi/client; style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style https://fonts.googleapis.com; img-src 'self' data: blob: https://*.googleusercontent.com; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://accounts.google.com/gsi/; frame-src https://accounts.google.com/gsi/"
        return html.replace('</head>', `  <meta http-equiv="Content-Security-Policy" content="${policy}" />\n  </head>`)
      },
    }
  }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), productionSecurityMeta()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: false,
      },
    },
  },
})
