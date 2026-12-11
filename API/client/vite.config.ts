import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // En dev, le client parle à /ws sur son propre port ; Vite relaie vers le serveur Node.
    // En prod, le serveur Node sert le client ET /ws : même URL, aucune configuration.
    proxy: { '/ws': { target: 'ws://localhost:8080', ws: true } },
    fs: { allow: ['..'] }, // le dossier shared est un niveau au-dessus
  },
})
