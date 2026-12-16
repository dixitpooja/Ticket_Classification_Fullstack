import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser calls /api/..., then Vite forwards the request to FastAPI.
const proxy = {
  '/api': {
    target: 'http://127.0.0.1:8000',
    changeOrigin: true,
    rewrite: path => path.replace(/^\/api/, ''),
  },
};

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
});
