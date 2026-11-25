import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { afterEach, describe, expect, it } from 'vitest';
import { startAquilaServer, type AquilaServerHandle } from './server.js';

function createTempRepo(): { repoRoot: string; uiDir: string } {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'aquila-server-test-'));
  const repoRoot = path.join(base, 'repo');
  const sliceDir = path.join(repoRoot, 'aquila-slices', 'alpha_slice');
  const capDir = path.join(sliceDir, 'capabilities');
  const uiDir = path.join(base, 'ui');

  fs.mkdirSync(capDir, { recursive: true });
  fs.mkdirSync(uiDir, { recursive: true });

  fs.writeFileSync(
    path.join(repoRoot, 'aquila-intentions.md'),
    `---
intentions:
  - id: test-intention
    title: "Test Intention"
    summary: "Verify live server and watcher behavior."
---

# Aquila Intentions

## Vision & Notes
Test repository vision.
`,
    'utf8',
  );

  fs.writeFileSync(
    path.join(sliceDir, 'aquila-slice-alpha_slice.md'),
    `---
slice: alpha_slice
summary: "Alpha test slice."
parent: null
children: []
calls: []
libraries: []
db_prefix: null
policy:
  preset: fully-automated
---

# Aquila Slice: \`alpha_slice\`

## Domain & Intent
Alpha test domain.

## Capabilities
- \`run_alpha\`: Runs alpha.

## Database
None

## Non-Functional Requirements
None
`,
    'utf8',
  );

  fs.writeFileSync(
    path.join(capDir, 'run_alpha.md'),
    `---
capability: run_alpha
title: "Run Alpha"
slice: alpha_slice
summary: "Runs alpha workflow."
intentions:
  - test-intention
exports:
  - runAlpha
calls: []
---

# Capability: Run Alpha

## Flow & Payloads
Simple flow.

## Rules & Edge Cases
None.

## Interface & Host Glue
\`\`\`ts
export function runAlpha(): void;
\`\`\`
`,
    'utf8',
  );

  fs.writeFileSync(
    path.join(uiDir, 'index.html'),
    '<!doctype html><html><body><div id="root">Aquila UI</div></body></html>',
    'utf8',
  );
  fs.writeFileSync(
    path.join(uiDir, 'bundle.js'),
    'console.log("aquila-ui");',
    'utf8',
  );

  return { repoRoot, uiDir };
}

describe('Aquila local HTTP/SSE server', () => {
  const handles: AquilaServerHandle[] = [];
  const tempDirs: string[] = [];

  afterEach(async () => {
    while (handles.length > 0) {
      const handle = handles.pop();
      if (handle) {
        await handle.close();
      }
    }
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('serves /api/model, /api/layout CRUD, static UI assets, and 404 for unknown API routes', async () => {
    const { repoRoot, uiDir } = createTempRepo();
    tempDirs.push(path.dirname(repoRoot));

    const handle = await startAquilaServer({
      targetPath: repoRoot,
      port: 0,
      uiDir,
      enableWatcher: false,
    });
    handles.push(handle);

    // GET /api/model
    const modelRes = await fetch(`${handle.url}/api/model`);
    expect(modelRes.status).toBe(200);
    expect(modelRes.headers.get('cache-control')).toBe('no-store');
    const model = (await modelRes.json()) as {
      meta: { repoName: string };
      slices: Array<{ slice: string }>;
      diagnostics: unknown[];
    };
    expect(model.meta.repoName).toBe('repo');
    expect(model.slices.map((s) => s.slice)).toEqual(['alpha_slice']);
    expect(model.diagnostics).toEqual([]);

    // GET /api/layout initially empty
    const emptyLayoutRes = await fetch(`${handle.url}/api/layout`);
    expect(emptyLayoutRes.status).toBe(200);
    expect(await emptyLayoutRes.json()).toEqual({});

    // PUT /api/layout persists to .aquila-layout.json
    const payload = { root: { alpha_slice: { x: 120, y: 240 } } };
    const putRes = await fetch(`${handle.url}/api/layout`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect(putRes.status).toBe(200);
    expect(await putRes.json()).toEqual({ ok: true });

    const savedLayoutRes = await fetch(`${handle.url}/api/layout`);
    expect(savedLayoutRes.status).toBe(200);
    expect(await savedLayoutRes.json()).toEqual(payload);
    expect(fs.existsSync(path.join(repoRoot, '.aquila-layout.json'))).toBe(true);

    // PUT /api/layout rejects malformed payloads
    const badRes = await fetch(`${handle.url}/api/layout`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ root: { alpha_slice: { x: 'nope', y: 0 } } }),
    });
    expect(badRes.status).toBe(400);

    // Unknown API route returns 404
    const notFoundRes = await fetch(`${handle.url}/api/does-not-exist`);
    expect(notFoundRes.status).toBe(404);

    // Static assets & SPA fallback
    const indexRes = await fetch(`${handle.url}/`);
    expect(indexRes.status).toBe(200);
    expect(await indexRes.text()).toContain('Aquila UI');

    const jsRes = await fetch(`${handle.url}/bundle.js`);
    expect(jsRes.status).toBe(200);
    expect(jsRes.headers.get('content-type')).toContain('javascript');
    expect(await jsRes.text()).toContain('aquila-ui');

    const spaRes = await fetch(`${handle.url}/intentions/deep-link`);
    expect(spaRes.status).toBe(200);
    expect(await spaRes.text()).toContain('Aquila UI');
  });

  it('streams SSE model-updated events and ignores .aquila-layout.json writes', async () => {
    const { repoRoot, uiDir } = createTempRepo();
    tempDirs.push(path.dirname(repoRoot));

    const handle = await startAquilaServer({
      targetPath: repoRoot,
      port: 0,
      uiDir,
      debounceMs: 30,
      heartbeatMs: 60_000,
      enableWatcher: true,
    });
    handles.push(handle);

    const receivedChunks: string[] = [];

    await new Promise<void>((resolve, reject) => {
      const req = http.get(`${handle.url}/api/events`, (res) => {
        expect(res.statusCode).toBe(200);
        expect(res.headers['content-type']).toContain('text/event-stream');

        res.setEncoding('utf8');
        res.on('data', (chunk: string) => {
          receivedChunks.push(chunk);
          if (receivedChunks.join('').includes('event: model-updated')) {
            req.destroy();
            resolve();
          }
        });

        // Write .aquila-layout.json first (should not emit model-updated)
        setTimeout(() => {
          fs.writeFileSync(
            path.join(repoRoot, '.aquila-layout.json'),
            JSON.stringify({ root: { alpha_slice: { x: 10, y: 20 } } }),
            'utf8',
          );
        }, 20);

        // Trigger explicit broadcast after verifying initial connection
        setTimeout(() => {
          handle.broadcastModelUpdated('test-update');
        }, 80);
      });

      req.on('error', (err) => {
        if ((err as NodeJS.ErrnoException).code === 'ECONNRESET') {
          resolve();
        } else {
          reject(err);
        }
      });
    });

    const combined = receivedChunks.join('');
    expect(combined).toContain(': connected');
    expect(combined).toContain('event: model-updated');
    expect(combined).toContain('test-update');
  });
});
