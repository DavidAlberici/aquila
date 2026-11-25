#!/usr/bin/env node
import {
  formatDiagnosticsReport,
  lintRepository,
} from '../aquila-slices/repo_scanner/index.js';
import { AQUILA_VERSION } from '../aquila-libraries/aquila_schema/index.js';

function printHelp(): void {
  console.log(`aquila (${AQUILA_VERSION}) — Aquila CLI & Architecture Visualizer

Usage:
  aquila lint [target-path] [--json]   Validate Aquila v0.2 governance contracts
  aquila map [target-path]             Launch interactive visualizer (wired in Work Order 04)
  aquila --help | -h                   Show this help message
  aquila --version | -v                Show Aquila protocol version`);
}

function main(argv: string[]): number {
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
    const rest = args.slice(1);
    if (rest.includes('--help') || rest.includes('-h')) {
      console.log('Usage: aquila map [target-path]');
      return 0;
    }
    console.log(
      'aquila map: interactive visualizer server and app shell will be wired in Work Order 04 (2026-11-25-04-cli-server-watcher-and-app-shell).',
    );
    return 0;
  }

  console.error(`Unknown command: ${command}`);
  printHelp();
  return 1;
}

process.exitCode = main(process.argv);
