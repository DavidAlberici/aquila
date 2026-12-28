#!/usr/bin/env node
/**
 * Aquila Command Center CLI (`0.7.20261228`)
 *
 * Modes:
 *   1. Update static React SPA HTML (auto-builds SPA template if missing or stale):
 *      node bin/aquila-command-center.mjs [target-repo] [--out aquila-map.html] [--build]
 *
 *   2. Prebuild React SPA template only:
 *      node bin/aquila-command-center.mjs --build-only
 *
 *   3. Live interactive React Dev Server (with live /__aquila/model.json rescanning):
 *      node bin/aquila-command-center.mjs [target-repo] --dev [--port 4177]
 *
 *   4. Zero-dependency Aquila Governance Linter:
 *      node bin/aquila-command-center.mjs [target-repo] --lint [--json]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanRepository } from '../scanner/scan.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const COMMAND_CENTER_ROOT = path.resolve(__dirname, '..');
const TEMPLATE_PATH = path.join(COMMAND_CENTER_ROOT, 'dist', 'template.html');

function newestMtimeMs(dirPath) {
  if (!fs.existsSync(dirPath)) return 0;
  let newest = 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name.startsWith('.')) continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      newest = Math.max(newest, newestMtimeMs(full));
    } else {
      newest = Math.max(newest, fs.statSync(full).mtimeMs);
    }
  }
  return newest;
}

function isTemplateStale() {
  if (!fs.existsSync(TEMPLATE_PATH)) return true;
  const templateMtime = fs.statSync(TEMPLATE_PATH).mtimeMs;
  const srcNewest = Math.max(
    newestMtimeMs(path.join(COMMAND_CENTER_ROOT, 'src')),
    fs.existsSync(path.join(COMMAND_CENTER_ROOT, 'vite.config.ts'))
      ? fs.statSync(path.join(COMMAND_CENTER_ROOT, 'vite.config.ts')).mtimeMs
      : 0,
  );
  return srcNewest > templateMtime;
}

async function buildSpaTemplate() {
  const { build } = await import('vite');
  console.log('Aquila Command Center: compiling React SPA bundle...');
  await build({
    configFile: path.join(COMMAND_CENTER_ROOT, 'vite.config.ts'),
    logLevel: 'warn',
  });
  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error(`Expected compiled SPA template at ${TEMPLATE_PATH}, but it was not generated.`);
  }
}

async function startDevServer(targetRepo, port) {
  process.env.AQUILA_TARGET_REPO = path.resolve(targetRepo);
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: path.join(COMMAND_CENTER_ROOT, 'vite.config.ts'),
    server: { port, open: false },
  });
  await server.listen();
  console.log(`\nAquila Command Center live dev server ready!`);
  console.log(`  Target Repo: ${process.env.AQUILA_TARGET_REPO}`);
  server.printUrls();
}

function escapeTitle(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function main() {
  const args = process.argv.slice(2);
  const isLint = args.includes('--lint');
  const asJson = args.includes('--json');
  const forceBuild = args.includes('--build');
  const buildOnly = args.includes('--build-only');
  const isDev = args.includes('--dev');

  let outPath = null;
  let targetDir = process.cwd();
  let devPort = 4177;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--out' && args[i + 1]) {
      outPath = args[i + 1];
      i++;
    } else if (args[i] === '--port' && args[i + 1]) {
      devPort = Number(args[i + 1]) || 4177;
      i++;
    } else if (!args[i].startsWith('-')) {
      targetDir = args[i];
    }
  }

  if (isLint) {
    const model = scanRepository(targetDir);
    if (asJson) {
      console.log(
        JSON.stringify(
          { ok: model.meta.stats.errors === 0, flowMode: model.meta.flowMode, ...model.meta.stats, diagnostics: model.diagnostics },
          null,
          2,
        ),
      );
    } else {
      const st = model.meta.stats;
      console.log(`Aquila Lint (v${model.meta.aquilaVersion}): ${st.errors === 0 ? 'PASS' : 'FAIL'}`);
      console.log(`  Scanned:  ${model.meta.scannedRoot}`);
      console.log(
        `  Entities: ${st.purposes} purposes | ${st.useCases} use cases | ${st.personas} personas | ${st.slices} slices | ${st.capabilities} capabilities | ${st.libraries} libraries`,
      );
      console.log(
        model.meta.flowMode === 'core-only'
          ? '  Flow:     core-only (no agentic-development/ queues; Flow & Queues view hidden)'
          : `  Flow:     ${model.flow.legacy ? 'legacy 0.6 queue (migration recommended)' : `preset ${model.flow.preset ?? 'unknown'}`} | ${model.flow.agents.length} agents | ${st.queueItems} queue items (${st.workOrders} work orders, ${st.humanPending} awaiting human)`,
      );
      console.log(`  Results:  ${st.errors} error(s), ${st.warnings} warning(s)`);
      for (const d of model.diagnostics) {
        console.log(`  [${d.severity.toUpperCase()}] ${d.code} (${d.entity}): ${d.message}`);
      }
    }
    process.exit(model.meta.stats.errors === 0 ? 0 : 1);
  }

  if (buildOnly) {
    await buildSpaTemplate();
    console.log(`Aquila Command Center template built at ${TEMPLATE_PATH}`);
    return;
  }

  if (isDev) {
    await startDevServer(targetDir, devPort);
    return;
  }

  if (forceBuild || isTemplateStale()) {
    await buildSpaTemplate();
  }

  const model = scanRepository(targetDir);
  const templateHtml = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const safeJson = JSON.stringify(model).replace(/<\//g, '<\\/');
  const pageTitle = escapeTitle(`Aquila Command Center — ${model.meta.repoName} (${model.meta.aquilaVersion})`);

  const finalHtml = templateHtml
    .replace('<!--__AQUILA_TITLE__-->', () => pageTitle)
    .replace('/*__AQUILA_MODEL_JSON__*/', () => safeJson);

  const resolvedOut = !outPath
    ? path.resolve(targetDir, 'aquila-map.html')
    : path.isAbsolute(outPath) || outPath.includes('/') || outPath.includes('\\')
      ? path.resolve(process.cwd(), outPath)
      : path.resolve(targetDir, outPath);
  fs.writeFileSync(resolvedOut, finalHtml, 'utf8');
  console.log(
    `Aquila Command Center generated at ${resolvedOut} (${model.meta.stats.slices} slices, ${model.meta.stats.libraries} libraries, ${model.meta.stats.purposes} purposes, ${model.meta.stats.useCases} use cases, ${model.meta.stats.personas} personas, flow: ${model.meta.flowMode}, ${model.meta.stats.errors} lint errors).`,
  );
}

main().catch((err) => {
  console.error('Aquila Command Center failed:', err);
  process.exit(1);
});
