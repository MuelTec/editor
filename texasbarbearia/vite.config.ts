// Domínio próprio (texasbarbearia.com) servindo na raiz → base '/'
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Firebase em chunk separado: muda pouco, fica em cache
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[/\\](@firebase|firebase)\b/ },
            { name: 'react', test: /node_modules[/\\](react|react-dom|react-router)/ },
          ],
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
});
