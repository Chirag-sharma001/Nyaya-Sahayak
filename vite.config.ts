import path from 'node:path';
import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react-swc';
import { defineConfig, loadEnv } from 'vite';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const port = Number(env.VITE_PORT) || 5173;

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@app': path.resolve(dirname, 'src/app'),
        '@features': path.resolve(dirname, 'src/features'),
        '@mocks': path.resolve(dirname, 'src/mocks'),
        '@shared': path.resolve(dirname, 'src/shared'),
        '@styles': path.resolve(dirname, 'src/styles'),
        '@test': path.resolve(dirname, 'src/test'),
        '@types': path.resolve(dirname, 'src/types')
      }
    },
    server: {
      host: true,
      port,
      strictPort: true
    },
    preview: {
      host: true,
      port
    },
    build: {
      target: 'es2022',
      sourcemap: env.VITE_GENERATE_SOURCEMAP === 'true',
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            mui: ['@mui/material', '@mui/icons-material'],
            query: ['@tanstack/react-query'],
            forms: ['react-hook-form', '@hookform/resolvers', 'zod']
          }
        }
      }
    },
    define: {
      __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0')
    }
  };
});