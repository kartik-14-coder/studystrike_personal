import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function localMysqlApiPlugin(): Plugin {
  const attachMiddleware = (
    middlewares: { use: (path: string, fn: (req: any, res: any) => Promise<void>) => void }
  ) => {
    middlewares.use('/api/state', async (req, res) => {
      const mod = await import('./api/state.mjs');
      await mod.default(req, res);
    });
  };

  return {
    name: 'local-mysql-api',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localMysqlApiPlugin()],
  base: './',
});
