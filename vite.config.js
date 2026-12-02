import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  server: { host: true }, // permite testar no celular pela rede local
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon-32.png', 'apple-touch-icon.png', 'logo-casa-recorte.png'],
      devOptions: { enabled: true },
      manifest: {
        name: 'Luz do Mundo',
        short_name: 'Luz do Mundo',
        description: 'Casa Luz do Mundo',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        theme_color: '#2F5D8A',
        background_color: '#ffffff', // combina com o fundo branco dos ícones
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
})
