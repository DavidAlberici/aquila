import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react-swc';
import { defineConfig, type Plugin } from 'vite';
import { scanRepository } from './scanner/scan.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function aquilaDevApiPlugin(): Plugin {
  return {
    name: 'aquila-dev-api',
    configureServer(server) {
      server.middlewares.use('/__aquila/model.json', (_req, res) => {
        try {
          const targetRepo = process.env.AQUILA_TARGET_REPO || path.resolve(__dirname, '../..');
          const model = scanRepository(targetRepo);
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(model));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
        }
      });
    },
  };
}

function aquilaSingleFileTemplatePlugin(): Plugin {
  return {
    name: 'aquila-singlefile-template',
    enforce: 'post',
    writeBundle(options, bundle) {
      const outDir = options.dir || path.join(__dirname, 'dist');
      const cssChunks: string[] = [];
      const jsChunks: string[] = [];

      for (const item of Object.values(bundle)) {
        if (item.type === 'asset' && item.fileName.endsWith('.css')) {
          cssChunks.push(typeof item.source === 'string' ? item.source : Buffer.from(item.source).toString('utf8'));
        } else if (item.type === 'chunk' && item.isEntry) {
          jsChunks.push(item.code);
        }
      }

      const safeInlineJs = jsChunks.join('\n').replace(/<\/script/gi, '<\\/script');
      const safeInlineCss = cssChunks.join('\n').replace(/<\/style/gi, '<\\/style');

      const templateHtml = [
        '<!DOCTYPE html>',
        '<html lang="en" data-theme="dark">',
        '<head>',
        '  <meta charset="UTF-8" />',
        '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
        '  <title><!--__AQUILA_TITLE__--></title>',
        '  <style>',
        safeInlineCss,
        '  </style>',
        '</head>',
        '<body>',
        '  <div id="root"></div>',
        '  <script>',
        '    window.__AQUILA_MODEL__ = /*__AQUILA_MODEL_JSON__*/;',
        '  </script>',
        '  <script>',
        safeInlineJs,
        '  </script>',
        '</body>',
        '</html>',
      ].join('\n');

      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'template.html'), templateHtml, 'utf8');
    },
  };
}

export default defineConfig({
  root: __dirname,
  plugins: [react(), aquilaDevApiPlugin(), aquilaSingleFileTemplatePlugin()],
  build: {
    outDir: path.join(__dirname, 'dist'),
    emptyOutDir: true,
    assetsInlineLimit: 100_000_000,
    cssCodeSplit: false,
    rollupOptions: {
      input: path.join(__dirname, 'index.html'),
      output: {
        format: 'iife',
        name: 'AquilaCommandCenterBundle',
        inlineDynamicImports: true,
      },
    },
  },
});
