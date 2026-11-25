// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AquilaModel } from '../aquila-libraries/aquila_schema/index.js';
import { App } from './App.js';

// Mock React Flow resize observer in jsdom
class ResizeObserverMock {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

class MockEventSource {
  static instances: MockEventSource[] = [];
  url: string;
  private listeners = new Map<string, Set<EventListener>>();

  constructor(url: string) {
    this.url = url;
    MockEventSource.instances.push(this);
  }

  addEventListener(type: string, listener: EventListener): void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)?.add(listener);
  }

  removeEventListener(type: string, listener: EventListener): void {
    this.listeners.get(type)?.delete(listener);
  }

  emit(type: string): void {
    const event = new Event(type);
    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }
  }

  close(): void {
    this.listeners.clear();
  }
}

function createSampleModel(repoName = 'aquila-demo'): AquilaModel {
  return {
    meta: {
      aquilaVersion: '0.2.20261125',
      repoName,
      scannedRoot: '/tmp/aquila-demo',
      slicesDir: '/tmp/aquila-demo/aquila-slices',
      hasIntentionsCatalog: true,
      hasQueueDir: true,
      intentionsVisionMarkdown: 'Keep architecture clean.',
      generatedAt: '2026-11-25T12:00:00.000Z',
      stats: {
        intentions: 1,
        slices: 1,
        rootSlices: 1,
        capabilities: 1,
        libraries: 0,
        dbTables: 0,
        queue: {
          total: 1,
          queue: 0,
          inProgress: 1,
          hitl: 0,
          completed: 0,
          active: 1,
        },
        errors: 0,
        warnings: 0,
      },
    },
    intentions: [
      {
        id: 'explore-architecture',
        title: 'Explore Architecture',
        summary: 'Navigate slices and capabilities.',
        source: 'catalog',
        capabilityCount: 1,
        enablingSlices: [
          { slice: 'repo_scanner', capabilities: ['scan_repository'] },
        ],
      },
    ],
    slices: [
      {
        slice: 'repo_scanner',
        folder: 'repo_scanner',
        filePath: 'aquila-slices/repo_scanner/aquila-slice-repo_scanner.md',
        summary: 'Scans repository contracts.',
        parent: null,
        children: [],
        calls: [],
        libraries: [],
        db_prefix: null,
        policy: { preset: 'fully-automated', instructions: [] },
        isPlanOnly: false,
        activePlans: [],
        exports: ['scanRepository'],
        inboundCalls: [],
        domainMarkdown: 'Scans repo.',
        capabilitiesMarkdown: '- scan_repository',
        databaseMarkdown: 'None',
        dbTables: [],
        nfrMarkdown: 'None',
        nfrItems: [],
        capabilities: [
          {
            capability: 'scan_repository',
            title: 'Scan Repository',
            slice: 'repo_scanner',
            summary: 'Parses Aquila files.',
            intentions: ['explore-architecture'],
            exports: ['scanRepository'],
            calls: [],
            isPlanOnly: false,
            filePath:
              'aquila-slices/repo_scanner/capabilities/scan_repository.md',
            flowMarkdown: 'Flow',
            rulesMarkdown: 'Rules',
            interfaceMarkdown: 'Interface',
          },
        ],
        workStatus: {
          hasUpcoming: true,
          topStatus: 'in-progress',
          directCount: 1,
          descendantCount: 0,
          totalActiveCount: 1,
          directOrderIds: ['2026-11-25-04-cli'],
          descendantOrderIds: [],
          hasDirectPlan: false,
          descendantPlanSlices: [],
        },
      },
    ],
    libraries: [],
    queue: {
      hasQueueDir: true,
      items: [
        {
          id: '2026-11-25-04-cli',
          fileName: '2026-11-25-04-cli.md',
          filePath:
            'agentic-development/development-queue/in-progress/2026-11-25-04-cli.md',
          status: 'in-progress',
          gateTag: null,
          title: 'Wire CLI Server',
          summary: 'Wire local server and app shell.',
          createdBy: 'aquila-cto',
          targetSlices: ['repo_scanner'],
          targetLibraries: [],
          dependsOn: null,
          resumeBranch: null,
          objectiveMarkdown: 'Wire server.',
          specsMarkdown: 'None.',
          glueMarkdown: 'Host glue.',
          decisionsMarkdown: 'Approved.',
          receiptMarkdown: 'In progress.',
        },
      ],
    },
    diagnostics: [],
  };
}

describe('App host shell', () => {
  beforeEach(() => {
    MockEventSource.instances = [];
    vi.stubGlobal('ResizeObserver', ResizeObserverMock);
    vi.stubGlobal('EventSource', MockEventSource);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('loads model and layout, switches tabs, supports cross-screen navigation, and refreshes on SSE', async () => {
    let modelResponse = createSampleModel('aquila-demo');

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/model') {
        return new Response(JSON.stringify(modelResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url === '/api/layout') {
        return new Response(JSON.stringify({}), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    // Initial render shows repo name, active work badge, and 0 errors pill
    await waitFor(() => {
      expect(screen.getByText('aquila-demo')).toBeInTheDocument();
    });
    expect(screen.getByTestId('active-work-badge')).toHaveTextContent('1');
    expect(screen.getByTestId('lint-health-pill')).toHaveTextContent('0 errors');

    // Open lint diagnostics popover
    fireEvent.click(screen.getByTestId('lint-health-pill'));
    expect(
      screen.getByText(/All Aquila governance contracts passed/i),
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });

    // Switch to CPO Intentions tab
    fireEvent.click(screen.getByRole('tab', { name: 'CPO Intentions' }));
    expect(screen.getByText('Explore Architecture')).toBeInTheDocument();

    // Switch to Work Board tab and verify active order
    fireEvent.click(screen.getByRole('tab', { name: /Work Board/i }));
    expect(screen.getByText('Wire CLI Server')).toBeInTheDocument();

    // Clicking target slice chip jumps back to CTO Slice Map tab
    fireEvent.click(screen.getByRole('button', { name: 'repo_scanner' }));
    expect(
      screen.getByRole('tab', { name: 'CTO Slice Map' }),
    ).toHaveAttribute('aria-selected', 'true');

    // SSE open + model-updated refreshes /api/model
    expect(MockEventSource.instances).toHaveLength(1);
    const sse = MockEventSource.instances[0];
    act(() => {
      sse.emit('open');
    });
    expect(screen.getByTestId('watcher-status-dot')).toHaveAttribute(
      'data-status',
      'live',
    );

    modelResponse = createSampleModel('aquila-demo-reloaded');
    act(() => {
      sse.emit('model-updated');
    });

    await waitFor(() => {
      expect(screen.getByText('aquila-demo-reloaded')).toBeInTheDocument();
    });
  });
});
