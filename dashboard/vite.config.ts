import { readFile } from 'node:fs/promises';
import { defineConfig, loadEnv, type Plugin } from 'vite';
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

// The question box on this computer. The Gemini key is read from the project's .env here and never reaches the browser.
const askLocally = (): Plugin => ({
  name: 'ask-locally',
  apply: 'serve',
  configureServer(server) {
    const env = loadEnv('development', '..', 'GEMINI_');
    const json = async (f: string) => JSON.parse(await readFile(`public/data/${f}`, 'utf8'));
    server.middlewares.use('/api/ask', async (req, res) => {
      const send = (status: number, body: object) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); };
      if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) return send(405, { error: 'not allowed' });
      try {
        let body = '';
        for await (const part of req) { body += part; if (body.length > 4000) return send(413, { error: 'too long' }); }
        const { ask } = await server.ssrLoadModule('/src/ask/server.ts');
        const [meta, posts, detective] = await Promise.all(['meta.json', 'posts.json', 'detective.json'].map(json));
        send(200, await ask(JSON.parse(body).question, { meta, posts, detective }, env.GEMINI_API_KEY, env.GEMINI_MODEL || 'gemini-3.5-flash-lite'));
      } catch (e) {
        server.config.logger.warn(`ask: ${e instanceof Error ? e.message : 'failed'}`);
        send(502, { error: 'no answer' });
      }
    });
  },
});

// On Vercel the site and the question box live at the same address.
if (process.env.VERCEL) process.env.VITE_ASK_URL ??= '/api/ask';

// base './' keeps every path relative, so the built site works on any static host or sub-folder.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), reloadOnNewData(), askLocally()],
  build: { target: 'es2022', sourcemap: false },
});
