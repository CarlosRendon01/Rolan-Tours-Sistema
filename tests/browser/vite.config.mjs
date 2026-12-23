import { mergeConfig } from 'vite';
import applicationConfig from '../../vite.config.js';

// Keep the mocked entry after BrowserRouter navigation or an HMR reload.
export default mergeConfig(applicationConfig, {
  server: { host:'127.0.0.1', port:5174, strictPort:true },
  plugins:[{
    name:'visual-fixture-entry',
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (request.headers.accept?.includes('text/html')) request.url='/tests/browser/index.html';
        next();
      });
    },
  }],
});
