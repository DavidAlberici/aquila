import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { LayoutPositions } from '../aquila-libraries/aquila_schema/index.js';
import {
  readLayoutPositions,
  resolveScanPaths,
  scanRepository,
  writeLayoutPositions,
  type ScanPaths,
} from '../aquila-slices/repo_scanner/index.js';

export interface AquilaServerOptions {
  targetPath?: string;
  port?: number;
  host?: string;
  uiDir?: string;
  heartbeatMs?: number;
  debounceMs?: number;
  enableWatcher?: boolean;
}

export interface AquilaServerHandle {
  server: http.Server;
  url: string;
  port: number;
  paths: ScanPaths;
  broadcastModelUpdated: (reason?: string) => void;
  close: () => Promise<void>;
}

const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_PORT = 4400;
const DEFAULT_HEARTBEAT_MS = 25_000;
const DEFAULT_DEBOUNCE_MS = 150;
const MAX_BODY_BYTES = 2 * 1024 * 1024;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

function getDefaultUiDir(): string {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(currentDir, '../ui');
}

function sendJson(
  res: http.ServerResponse,
  statusCode: number,
  payload: unknown,
): void {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        reject(new Error('EMPTY_BODY'));
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function isValidLayoutPayload(value: unknown): value is LayoutPositions {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  for (const scopeValue of Object.values(value as Record<string, unknown>)) {
    if (
      typeof scopeValue !== 'object' ||
      scopeValue === null ||
      Array.isArray(scopeValue)
    ) {
      return false;
    }

    for (const pos of Object.values(scopeValue as Record<string, unknown>)) {
      if (typeof pos !== 'object' || pos === null || Array.isArray(pos)) {
        return false;
      }
      const record = pos as Record<string, unknown>;
      if (typeof record.x !== 'number' || typeof record.y !== 'number') {
        return false;
      }
    }
  }

  return true;
}

function shouldIgnoreWatchEvent(filename: string | null): boolean {
  if (!filename) return false;
  const normalized = filename.replace(/\\/g, '/');
  if (
    normalized === '.aquila-layout.json' ||
    normalized.endsWith('/.aquila-layout.json')
  ) {
    return true;
  }
  if (
    normalized.includes('/.git/') ||
    normalized.startsWith('.git/') ||
    normalized.includes('/node_modules/') ||
    normalized.startsWith('node_modules/') ||
    normalized.includes('/dist/') ||
    normalized.startsWith('dist/')
  ) {
    return true;
  }
  return false;
}

function watchDirectorySafe(
  dirPath: string,
  onChange: (filename: string | null) => void,
): fs.FSWatcher | null {
  if (!fs.existsSync(dirPath)) {
    return null;
  }

  try {
    return fs.watch(dirPath, { recursive: true }, (_eventType, filename) => {
      const name = typeof filename === 'string' ? filename : null;
      if (shouldIgnoreWatchEvent(name)) return;
      onChange(name);
    });
  } catch {
    try {
      return fs.watch(dirPath, (_eventType, filename) => {
        const name = typeof filename === 'string' ? filename : null;
        if (shouldIgnoreWatchEvent(name)) return;
        onChange(name);
      });
    } catch {
      return null;
    }
  }
}

function watchSingleFileSafe(
  filePath: string,
  onChange: (filename: string | null) => void,
): fs.FSWatcher | null {
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const baseName = path.basename(filePath);
  const parentDir = path.dirname(filePath);

  try {
    return fs.watch(parentDir, (_eventType, filename) => {
      const name = typeof filename === 'string' ? filename : null;
      if (!name || name === baseName) {
        onChange(baseName);
      }
    });
  } catch {
    return null;
  }
}

function serveStaticFile(
  uiDir: string,
  pathname: string,
  res: http.ServerResponse,
): void {
  const decoded = decodeURIComponent(pathname);
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const resolvedUiDir = path.resolve(uiDir);
  let targetFile = path.resolve(resolvedUiDir, relative);

  if (
    targetFile !== resolvedUiDir &&
    !targetFile.startsWith(resolvedUiDir + path.sep)
  ) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
    targetFile = path.join(resolvedUiDir, 'index.html');
  }

  if (!fs.existsSync(targetFile)) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(
      'Aquila UI bundle not found in dist/ui/. Run `npm --prefix packages/aquila-cli run build` first.',
    );
    return;
  }

  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  const cacheControl =
    ext === '.html' ? 'no-store' : 'public, max-age=31536000, immutable';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  });
  fs.createReadStream(targetFile).pipe(res);
}

export function openBrowserUrl(url: string): void {
  try {
    if (process.platform === 'win32') {
      const child = spawn('cmd', ['/c', 'start', '', url], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    } else if (process.platform === 'darwin') {
      const child = spawn('open', [url], { detached: true, stdio: 'ignore' });
      child.unref();
    } else {
      const child = spawn('xdg-open', [url], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    }
  } catch {
    // Non-fatal in headless environments.
  }
}

export async function startAquilaServer(
  options: AquilaServerOptions = {},
): Promise<AquilaServerHandle> {
  const host = options.host ?? DEFAULT_HOST;
  const requestedPort = options.port ?? DEFAULT_PORT;
  const uiDir = options.uiDir ?? getDefaultUiDir();
  const heartbeatMs = options.heartbeatMs ?? DEFAULT_HEARTBEAT_MS;
  const debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
  const enableWatcher = options.enableWatcher ?? true;

  const paths = resolveScanPaths(options.targetPath);
  const sseClients = new Set<http.ServerResponse>();
  const watchers: fs.FSWatcher[] = [];
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let closed = false;

  const broadcastModelUpdated = (reason = 'fs-change'): void => {
    if (closed) return;
    const payload = JSON.stringify({
      timestamp: new Date().toISOString(),
      reason,
    });
    const message = `event: model-updated\ndata: ${payload}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(message);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  const scheduleBroadcast = (filename: string | null): void => {
    if (closed) return;
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      broadcastModelUpdated(filename ?? 'fs-change');
    }, debounceMs);
  };

  if (enableWatcher) {
    const watchedDirs = new Set<string>();
    for (const dir of [paths.slicesDir, paths.librariesDir, paths.queueDir]) {
      if (dir && !watchedDirs.has(dir)) {
        watchedDirs.add(dir);
        const watcher = watchDirectorySafe(dir, scheduleBroadcast);
        if (watcher) watchers.push(watcher);
      }
    }

    if (paths.intentionsFile) {
      const watcher = watchSingleFileSafe(
        paths.intentionsFile,
        scheduleBroadcast,
      );
      if (watcher) watchers.push(watcher);
    }
  }

  const heartbeatInterval = setInterval(() => {
    if (closed) return;
    for (const client of sseClients) {
      try {
        client.write(': heartbeat\n\n');
      } catch {
        sseClients.delete(client);
      }
    }
  }, heartbeatMs);
  heartbeatInterval.unref();

  const server = http.createServer(async (req, res) => {
    const method = req.method ?? 'GET';
    const rawUrl = req.url ?? '/';
    const parsedUrl = new URL(rawUrl, `http://${host}`);
    const pathname = parsedUrl.pathname;

    try {
      if (pathname === '/api/model' && method === 'GET') {
        const model = scanRepository(paths);
        sendJson(res, 200, model);
        return;
      }

      if (pathname === '/api/layout' && method === 'GET') {
        const positions = readLayoutPositions(paths.repoRoot);
        sendJson(res, 200, positions);
        return;
      }

      if (pathname === '/api/layout' && method === 'PUT') {
        try {
          const body = await readJsonBody(req);
          if (!isValidLayoutPayload(body)) {
            sendJson(res, 400, { error: 'Invalid layout payload' });
            return;
          }
          writeLayoutPositions(paths.repoRoot, body);
          sendJson(res, 200, { ok: true });
        } catch (err) {
          const code = err instanceof Error ? err.message : 'BAD_REQUEST';
          if (code === 'PAYLOAD_TOO_LARGE') {
            sendJson(res, 413, { error: 'Layout payload too large' });
          } else {
            sendJson(res, 400, { error: 'Invalid JSON body' });
          }
        }
        return;
      }

      if (pathname === '/api/events' && method === 'GET') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
        });
        res.write(': connected\n\n');
        sseClients.add(res);
        req.on('close', () => {
          sseClients.delete(res);
        });
        return;
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: 'Not found' });
        return;
      }

      if (method !== 'GET' && method !== 'HEAD') {
        res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Method Not Allowed');
        return;
      }

      serveStaticFile(uiDir, pathname, res);
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Internal server error',
      });
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(requestedPort, host, () => {
      server.removeListener('error', reject);
      resolve();
    });
  });

  const address = server.address();
  const actualPort =
    typeof address === 'object' && address !== null
      ? address.port
      : requestedPort;
  const url = `http://${host}:${actualPort}`;

  const close = async (): Promise<void> => {
    if (closed) return;
    closed = true;

    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    clearInterval(heartbeatInterval);

    for (const watcher of watchers) {
      try {
        watcher.close();
      } catch {
        // ignore
      }
    }
    watchers.length = 0;

    for (const client of sseClients) {
      try {
        client.end();
      } catch {
        // ignore
      }
    }
    sseClients.clear();

    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
    });
  };

  return {
    server,
    url,
    port: actualPort,
    paths,
    broadcastModelUpdated,
    close,
  };
}
