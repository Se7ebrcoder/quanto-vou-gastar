import { loadEnvironment } from './config/environment';
import { buildApp } from './app';

async function main() {
  const env = loadEnvironment();
  const app = await buildApp({ env });
  if (!env.GOOGLE_MAPS_SERVER_KEY) {
    app.log.warn('GOOGLE_MAPS_SERVER_KEY não definida: rotas, geocodificação e postos responderão 503.');
  }
  await app.listen({ port: env.PORT, host: env.HOST });
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
