// @aquila-slice slice_inspector

import React from 'react';

interface MarkdownProseProps {
  content: string;
  className?: string;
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

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function MarkdownProse({ content, className }: MarkdownProseProps): React.JSX.Element {
  const trimmed = content.trim();
  if (!trimmed) {
    return <p className="text-xs italic text-slate-500">None</p>;
  }

  const lines = trimmed.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let idx = 0;
  let blockKey = 0;

  while (idx < lines.length) {
    const line = lines[idx] ?? '';
    const stripped = line.trim();

    if (!stripped) {
      idx += 1;
      continue;
    }

    // Fenced code block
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
          className="overflow-x-auto rounded-md border border-slate-700/80 bg-slate-950/80 p-3 font-mono text-xs leading-relaxed text-slate-200"
          data-language={lang || undefined}
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      );
      continue;
    }

    // Markdown table
    if (
      stripped.includes('|') &&
      idx + 1 < lines.length &&
      isTableSeparator(lines[idx + 1] ?? '')
    ) {
      const headers = splitTableRow(stripped);
      idx += 2;
      const rows: string[][] = [];
      while (idx < lines.length) {
        const rowLine = (lines[idx] ?? '').trim();
        if (!rowLine || !rowLine.includes('|')) break;
        rows.push(splitTableRow(rowLine));
        idx += 1;
      }
      blocks.push(
        <div key={blockKey++} className="overflow-x-auto rounded-md border border-slate-700/80">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-800/80 text-slate-300">
              <tr>
                {headers.map((header, hIdx) => (
                  <th key={hIdx} className="border-b border-slate-700 px-2.5 py-1.5 font-medium">
                    {renderInlineTokens(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-900/50 text-slate-300">
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-2.5 py-1.5 align-top">
                      {renderInlineTokens(row[cIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(stripped);
    if (headingMatch) {
      const level = headingMatch[1]?.length ?? 3;
      const headingText = headingMatch[2] ?? '';
      const sizeClass =
        level === 1
          ? 'text-sm font-semibold text-slate-100'
          : level === 2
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

    // Bullet list
    if (/^[-*]\s+/.test(stripped)) {
      const items: string[] = [];
      while (idx < lines.length && /^[-*]\s+/.test((lines[idx] ?? '').trim())) {
        items.push((lines[idx] ?? '').trim().replace(/^[-*]\s+/, ''));
        idx += 1;
      }
      blocks.push(
        <ul key={blockKey++} className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-300">
          {items.map((item, iIdx) => (
            <li key={iIdx}>{renderInlineTokens(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(stripped)) {
      const items: string[] = [];
      while (idx < lines.length && /^\d+\.\s+/.test((lines[idx] ?? '').trim())) {
        items.push((lines[idx] ?? '').trim().replace(/^\d+\.\s+/, ''));
        idx += 1;
      }
      blocks.push(
        <ol key={blockKey++} className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-slate-300">
          {items.map((item, iIdx) => (
            <li key={iIdx}>{renderInlineTokens(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Paragraph (collect consecutive plain lines)
    const paraLines: string[] = [];
    while (idx < lines.length) {
      const cur = (lines[idx] ?? '').trim();
      if (
        !cur ||
        cur.startsWith('```') ||
        /^#{1,4}\s+/.test(cur) ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        (cur.includes('|') && idx + 1 < lines.length && isTableSeparator(lines[idx + 1] ?? ''))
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

  return <div className={className ? `space-y-2 ${className}` : 'space-y-2'}>{blocks}</div>;
}
