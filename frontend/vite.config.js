import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  // The existing demo account lives in the project root environment. Expose its
  // credentials only to the local development login screen, never a build.
  const local = command === 'serve' && mode === 'development' ? loadEnv(mode, '..', '') : {};
  return {
    plugins: [react()],
    define: command === 'serve' && mode === 'development' ? {
    'import.meta.env.VITE_DEMO_EMAIL': JSON.stringify(local.DEMO_EMAIL || ''),
    'import.meta.env.VITE_DEMO_PASSWORD': JSON.stringify(local.DEMO_PASSWORD || ''),
    } : {},
    server: {
      port: Number(process.env.FRONTEND_PORT || 5173),
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${process.env.BACKEND_PORT || 3001}`,
          changeOrigin: true,
        },
      },
    },
  };
});
