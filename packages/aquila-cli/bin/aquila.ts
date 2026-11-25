#!/usr/bin/env node
import {
  formatDiagnosticsReport,
  lintRepository,
  scanRepository,
} from '../aquila-slices/repo_scanner/index.js';
import { AQUILA_VERSION } from '../aquila-libraries/aquila_schema/index.js';
import { openBrowserUrl, startAquilaServer } from './server.js';

function printHelp(): void {
  console.log(`aquila (${AQUILA_VERSION}) — Aquila CLI & Architecture Visualizer

Usage:
  aquila map [target-path] [--port 4400] [--no-open]   Launch live architecture visualizer
  aquila lint [target-path] [--json]                   Validate Aquila v0.2 governance contracts
  aquila --help | -h                                   Show this help message
  aquila --version | -v                                Show Aquila protocol version`);
}

interface ParsedMapArgs {
  targetPath?: string;
  port: number;
  noOpen: boolean;
  help: boolean;
  error?: string;
}

function parseMapArgs(rest: string[]): ParsedMapArgs {
  let targetPath: string | undefined;
  let port = 4400;
  let noOpen = false;
  let help = false;

  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === '--help' || arg === '-h') {
      help = true;
      continue;
    }
    if (arg === '--no-open') {
      noOpen = true;
      continue;
    }
    if (arg === '--port' || arg === '-p') {
      const next = rest[i + 1];
      if (!next) {
        return { port, noOpen, help, error: 'Missing value for --port' };
      }
      const parsed = Number(next);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
        return { port, noOpen, help, error: `Invalid port: ${next}` };
      }
      port = parsed;
      i += 1;
      continue;
    }
    if (arg.startsWith('--port=')) {
      const raw = arg.slice('--port='.length);
      const parsed = Number(raw);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
        return { port, noOpen, help, error: `Invalid port: ${raw}` };
      }
      port = parsed;
      continue;
    }
    if (arg.startsWith('-')) {
      return { port, noOpen, help, error: `Unknown option: ${arg}` };
    }
    if (!targetPath) {
      targetPath = arg;
    }
  }

  return { targetPath, port, noOpen, help };
}

async function runMapCommand(rest: string[]): Promise<number> {
  const parsed = parseMapArgs(rest);
  if (parsed.help) {
    console.log('Usage: aquila map [target-path] [--port 4400] [--no-open]');
    return 0;
  }
  if (parsed.error) {
    console.error(`aquila map: ${parsed.error}`);
    return 1;
  }

  const handle = await startAquilaServer({
    targetPath: parsed.targetPath,
    port: parsed.port,
  });

  const model = scanRepository(handle.paths);
  const errorCount = model.diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = model.diagnostics.filter((d) => d.severity === 'warning').length;
  const totalWorkOrders = model.queue.items.length;

  console.log(`Aquila Visualizer (${AQUILA_VERSION})`);
  console.log(`  URL:    ${handle.url}`);
  console.log(`  Root:   ${handle.paths.repoRoot}`);
  console.log(
    `  Model:  ${model.slices.length} slices · ${model.libraries.length} libraries · ${model.intentions.length} intentions · ${totalWorkOrders} work orders`,
  );
  console.log(`  Lint:   ${errorCount} errors · ${warningCount} warnings`);
  console.log('  Watch:  live updates enabled (press Ctrl+C to stop)');

  if (!parsed.noOpen) {
    openBrowserUrl(handle.url);
  }

  let shuttingDown = false;
  const shutdown = async (): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    await handle.close();
    process.exit(0);
  };

  process.once('SIGINT', () => {
    void shutdown();
  });
  process.once('SIGTERM', () => {
    void shutdown();
  });

  return 0;
}

async function main(argv: string[]): Promise<number> {
  const args = argv.slice(2);
  const command = args[0];

  if (!command || command === '--help' || command === '-h' || command === 'help') {
    printHelp();
    return 0;
  }

  if (command === '--version' || command === '-v') {
    console.log(AQUILA_VERSION);
    return 0;
  }

  if (command === 'lint') {
    const rest = args.slice(1);
    if (rest.includes('--help') || rest.includes('-h')) {
      console.log('Usage: aquila lint [target-path] [--json]');
      return 0;
    }
    const asJson = rest.includes('--json');
    const targetPath = rest.find((arg) => !arg.startsWith('-'));
    const result = lintRepository(targetPath);

    if (asJson) {
      console.log(
        JSON.stringify(
          {
            ok: result.ok,
            errors: result.errors,
            warnings: result.warnings,
            diagnostics: result.diagnostics,
            meta: result.model.meta,
          },
          null,
          2,
        ),
      );
    } else {
      console.log(formatDiagnosticsReport(result));
    }

    return result.ok ? 0 : 1;
  }

  if (command === 'map') {
    return runMapCommand(args.slice(1));
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  return 1;
}

main(process.argv)
  .then((code) => {
    if (code !== 0) {
      process.exitCode = code;
    }
  })
  .catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  });
