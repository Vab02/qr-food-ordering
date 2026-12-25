import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Allow phones on the same Wi-Fi to reach the dev server if needed
    host: true,
    proxy: {
      // Forward /api requests from React (5173) to Spring Boot (8080)
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});
