// @aquila-slice queue_board
// @aquila-capability browse_work_queue

import React from 'react';

interface QueueMarkdownProps {
  content: string;
  emptyLabel?: string;
}

function renderInlineTokens(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[0.85em] text-sky-300"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-slate-100">
          {token.slice(2, -2)}
        </strong>,
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function QueueMarkdown({
  content,
  emptyLabel = 'None recorded.',
}: QueueMarkdownProps): React.JSX.Element {
  const trimmed = content.trim();
  if (!trimmed) {
    return <p className="text-xs italic text-slate-500">{emptyLabel}</p>;
  }

  const lines = trimmed.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let idx = 0;
  let blockKey = 0;

  while (idx < lines.length) {
    const stripped = (lines[idx] ?? '').trim();

    if (!stripped) {
      idx += 1;
      continue;
    }

    if (stripped.startsWith('```')) {
      const lang = stripped.slice(3).trim();
      const codeLines: string[] = [];
      idx += 1;
      while (idx < lines.length && !(lines[idx] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[idx] ?? '');
        idx += 1;
      }
      if (idx < lines.length) {
        idx += 1;
      }
      blocks.push(
        <pre
          key={blockKey++}
          data-language={lang || undefined}
          className="overflow-x-auto rounded-md border border-slate-800 bg-slate-950/90 p-3 font-mono text-xs leading-relaxed text-slate-200"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(stripped);
    if (headingMatch) {
      const level = headingMatch[1]?.length ?? 3;
      const headingText = headingMatch[2] ?? '';
      const sizeClass =
        level <= 2
          ? 'text-xs font-semibold uppercase tracking-wide text-slate-200'
          : 'text-xs font-semibold text-slate-300';
      blocks.push(
        <p key={blockKey++} className={sizeClass}>
          {renderInlineTokens(headingText)}
        </p>,
      );
      idx += 1;
      continue;
    }

    if (/^[-*]\s+/.test(stripped)) {
      const items: string[] = [];
      while (idx < lines.length && /^[-*]\s+/.test((lines[idx] ?? '').trim())) {
        items.push((lines[idx] ?? '').trim().replace(/^[-*]\s+/, ''));
        idx += 1;
      }
      blocks.push(
        <ul
          key={blockKey++}
          className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-300"
        >
          {items.map((item, iIdx) => (
            <li key={iIdx}>{renderInlineTokens(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(stripped)) {
      const items: string[] = [];
      while (idx < lines.length && /^\d+\.\s+/.test((lines[idx] ?? '').trim())) {
        items.push((lines[idx] ?? '').trim().replace(/^\d+\.\s+/, ''));
        idx += 1;
      }
      blocks.push(
        <ol
          key={blockKey++}
          className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-slate-300"
        >
          {items.map((item, iIdx) => (
            <li key={iIdx}>{renderInlineTokens(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paraLines: string[] = [];
    while (idx < lines.length) {
      const cur = (lines[idx] ?? '').trim();
      if (
        !cur ||
        cur.startsWith('```') ||
        /^#{1,4}\s+/.test(cur) ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      idx += 1;
    }
    blocks.push(
      <p key={blockKey++} className="text-xs leading-relaxed text-slate-300">
        {renderInlineTokens(paraLines.join(' '))}
      </p>,
    );
  }

  return <div className="space-y-2">{blocks}</div>;
}
