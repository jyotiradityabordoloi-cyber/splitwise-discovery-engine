import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Vite updates open tabs when code changes, but not when the engine writes new data. Without this, a tab can show a new page with old numbers.
const reloadOnNewData = (): Plugin => ({
  name: 'reload-on-new-data',
  configureServer(server) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    server.watcher.on('change', (file) => {
      if (!file.replace(/\\/g, '/').includes('/public/data/')) return;
      clearTimeout(timer); // the export writes several files, so wait for the last one
      timer = setTimeout(() => server.ws.send({ type: 'full-reload' }), 1000);
    });
  },
});

// base './' keeps every path relative, so the built site works on any static host or sub-folder.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), reloadOnNewData()],
  build: { target: 'es2022', sourcemap: false },
});
