import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)]+\))/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length >= 2) {
      return <code key={i}>{tok.slice(1, -1)}</code>;
    }
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length >= 4) {
      return (
        <strong key={i} style={{ color: 'var(--fg)' }}>
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && !tok.startsWith('**') && tok.length >= 3) {
      return <em key={i}>{tok.slice(1, -1)}</em>;
    }
    const linkMatch = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target={linkMatch[2].startsWith('#') ? undefined : '_blank'}
          rel={linkMatch[2].startsWith('#') ? undefined : 'noreferrer'}
          style={{ color: 'var(--primary)', textDecoration: 'underline' }}
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function splitTableRow(row: string): string[] {
  const trimmed = row.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((c) => c.trim());
}

export const MarkdownBlock: React.FC<{ content: string; emptyLabel?: string }> = ({
  content,
  emptyLabel = 'None specified.',
}) => {
  if (!content || !content.trim()) {
    return <div className="aq-md">{emptyLabel}</div>;
  }

  const blocks: React.ReactNode[] = [];
  const lines = content.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code fences
    const fence = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (fence) {
      const marker = fence[1][0];
      const lang = fence[2].trim();
      i++;
      const codeLines: string[] = [];
      while (i < lines.length && !lines[i].trimStart().startsWith(marker.repeat(3))) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <div key={`pre-${i}`} style={{ position: 'relative' }}>
          {lang && (
            <span
              className="mono"
              style={{
                position: 'absolute',
                top: 6,
                right: 10,
                fontSize: 10,
                color: 'var(--muted)',
                textTransform: 'uppercase',
              }}
            >
              {lang}
            </span>
          )}
          <pre>
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>,
      );
      continue;
    }

    if (line.trim() === '') {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*(?:---+|\*\*\*+)\s*$/.test(line)) {
      blocks.push(
        <hr
          key={`hr-${i}`}
          style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0' }}
        />,
      );
      i++;
      continue;
    }

    // Headings H1..H5
    const hMatch = line.match(/^(#{1,5})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const fontSize = level === 1 ? 15.5 : level === 2 ? 14 : level === 3 ? 13 : 12.5;
      blocks.push(
        <div
          key={`h-${i}`}
          style={{
            fontWeight: 700,
            color: 'var(--fg)',
            marginTop: blocks.length === 0 ? 0 : level <= 2 ? 14 : 9,
            marginBottom: 5,
            fontSize,
            paddingBottom: level <= 2 ? 4 : 0,
            borderBottom: level <= 2 ? '1px solid var(--border)' : undefined,
          }}
        >
          {renderInline(hMatch[2])}
        </div>,
      );
      i++;
      continue;
    }

    // GFM Tables
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim() !== '' && lines[i].includes('|')) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`tbl-${i}`} style={{ overflowX: 'auto', margin: '8px 0 12px' }}>
          <table className="aq-table">
            <thead>
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx}>{renderInline(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, rIdx) => (
                <tr key={rIdx}>
                  {headers.map((_, cIdx) => (
                    <td key={cIdx}>{renderInline(r[cIdx] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, '').trim());
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          style={{
            margin: '6px 0 10px',
            padding: '6px 12px',
            borderLeft: '3px solid var(--primary)',
            background: 'var(--bg-subtle)',
            borderRadius: '0 6px 6px 0',
            color: 'var(--fg)',
          }}
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>,
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`}>
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`}>
          {items.map((it, idx) => (
            <li key={idx}>{renderInline(it)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Paragraph
    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^\s*(`{3,}|~{3,})/.test(lines[i]) &&
      !/^\s*(?:---+|\*\*\*+)\s*$/.test(lines[i]) &&
      !/^#{1,5}\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i]) &&
      !/^\s*(?:[-*]|\d+\.)\s+/.test(lines[i])
    ) {
      para.push(lines[i].trim());
      i++;
    }
    blocks.push(<p key={`p-${i}`}>{renderInline(para.join(' '))}</p>);
  }

  return <div className="aq-md">{blocks}</div>;
};
