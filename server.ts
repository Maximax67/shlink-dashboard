import { createRequestHandler } from '@react-router/express';
import express from 'express';

const { NODE_ENV, SHLINK_DASHBOARD_PORT = '3005', VITE_SHLINK_DASHBOARD_BASE_PATH = '' } = process.env;
const isProd = NODE_ENV === 'production';
const BASE_PATH = VITE_SHLINK_DASHBOARD_BASE_PATH.replace(/\/$/, '');

const viteDevServer = isProd
  ? null
  : await import('vite').then(
    (vite) =>
      vite.createServer({
        server: { middlewareMode: true },
      }),
  );

const app = express();

if (viteDevServer) {
  app.use(viteDevServer.middlewares);
} else {
  app.use(BASE_PATH || '/', express.static('client'));
}

const build = viteDevServer
  ? () => viteDevServer.ssrLoadModule('virtual:react-router/server-build')
  // @ts-expect-error This code branch is used only when that file is built
  : await import('./server/index.js');

app.all('*splat', createRequestHandler({ build }));

const port = Number(SHLINK_DASHBOARD_PORT);
app.listen(port, () => console.log(`App listening on http://localhost:${port}`));
