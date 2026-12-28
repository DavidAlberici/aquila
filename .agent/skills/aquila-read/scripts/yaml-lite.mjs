/**
 * Aquila Zero-Dependency YAML-Lite Parser (`0.7.20261228`)
 *
 * Minimal, deterministic YAML subset parser (block mappings, sequences, flow
 * collections, quoted scalars, block scalars, inline comments) shared by
 * `read-context.mjs`, `layer-guard.mjs`, `layers-spec.mjs`, and
 * `aquila-flow/scripts/aquila-step.mjs`. Mirrors the Aquila Command Center
 * scanner parser so contracts parse identically everywhere.
 */

function stripInlineComment(line) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && inDouble) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) {
      if (inSingle && line[i + 1] === "'") {
        i++;
        continue;
      }
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
    } else if (ch === '#' && !inSingle && !inDouble) {
      if (i === 0 || /\s/.test(line[i - 1])) {
        return line.slice(0, i).trimEnd();
      }
    }
  }
  return line.trimEnd();
}

function splitTopLevel(str, delimiter = ',') {
  const parts = [];
  let current = '';
  let depthSquare = 0;
  let depthCurly = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\' && inDouble) {
      current += ch + (str[i + 1] ?? '');
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) {
      if (inSingle && str[i + 1] === "'") {
        current += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
      current += ch;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      current += ch;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === '[') depthSquare++;
      else if (ch === ']') depthSquare = Math.max(0, depthSquare - 1);
      else if (ch === '{') depthCurly++;
      else if (ch === '}') depthCurly = Math.max(0, depthCurly - 1);
      else if (ch === delimiter && depthSquare === 0 && depthCurly === 0) {
        parts.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim().length > 0) parts.push(current.trim());
  return parts;
}

function findUnquotedColon(str) {
  let inSingle = false;
  let inDouble = false;
  let depthSquare = 0;
  let depthCurly = 0;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\' && inDouble) {
      i++;
      continue;
    }
    if (ch === "'" && !inDouble) {
      if (inSingle && str[i + 1] === "'") {
        i++;
        continue;
      }
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === '[') depthSquare++;
      else if (ch === ']') depthSquare = Math.max(0, depthSquare - 1);
      else if (ch === '{') depthCurly++;
      else if (ch === '}') depthCurly = Math.max(0, depthCurly - 1);
      else if (ch === ':' && depthSquare === 0 && depthCurly === 0) {
        if (i === str.length - 1 || /\s/.test(str[i + 1])) return i;
      }
    }
  }
  return -1;
}

function unquoteDouble(raw) {
  const inner = raw.slice(1, -1);
  return inner.replace(/\\(["\\ntr0]|u[0-9a-fA-F]{4})/g, (_, esc) => {
    if (esc === '"') return '"';
    if (esc === '\\') return '\\';
    if (esc === 'n') return '\n';
    if (esc === 't') return '\t';
    if (esc === 'r') return '\r';
    if (esc === '0') return '\0';
    if (esc.startsWith('u')) return String.fromCharCode(parseInt(esc.slice(1), 16));
    return esc;
  });
}

function parseFlowValue(raw) {
  const val = raw.trim();
  if (val === '' || val === 'null' || val === 'Null' || val === 'NULL' || val === '~') return null;
  if (val === 'true' || val === 'True' || val === 'TRUE') return true;
  if (val === 'false' || val === 'False' || val === 'FALSE') return false;
  if (val.startsWith('"') && val.endsWith('"') && val.length >= 2) return unquoteDouble(val);
  if (val.startsWith("'") && val.endsWith("'") && val.length >= 2) {
    return val.slice(1, -1).replace(/''/g, "'");
  }
  if (val.startsWith('[') && val.endsWith(']')) {
    const inner = val.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner, ',').map((item) => parseFlowValue(item));
  }
  if (val.startsWith('{') && val.endsWith('}')) {
    const inner = val.slice(1, -1).trim();
    const obj = {};
    if (!inner) return obj;
    for (const pair of splitTopLevel(inner, ',')) {
      const colonIdx = findUnquotedColon(pair);
      if (colonIdx !== -1) {
        const k = parseFlowValue(pair.slice(0, colonIdx).trim());
        const v = parseFlowValue(pair.slice(colonIdx + 1).trim());
        obj[String(k)] = v;
      }
    }
    return obj;
  }
  if (/^-?\d+(\.\d+)?$/.test(val)) return Number(val);
  return val;
}

export function parseYaml(yamlText) {
  const rawLines = yamlText.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const lines = rawLines.map((raw) => {
    const indent = (raw.match(/^[ ]*/) ?? [''])[0].length;
    const text = stripInlineComment(raw.slice(indent));
    return { raw, indent, text };
  });

  let idx = 0;
  function skipEmpty() {
    while (idx < lines.length && lines[idx].text === '') idx++;
  }

  function parseBlockScalar(header, parentIndent) {
    const folded = header.startsWith('>');
    const chomp = header.includes('-') ? 'strip' : header.includes('+') ? 'keep' : 'clip';
    idx++;
    const collected = [];
    let blockIndent = null;
    while (idx < lines.length) {
      const line = lines[idx];
      if (line.raw.trim() === '') {
        collected.push('');
        idx++;
        continue;
      }
      const lineIndent = (line.raw.match(/^[ ]*/) ?? [''])[0].length;
      if (lineIndent <= parentIndent) break;
      if (blockIndent === null) blockIndent = lineIndent;
      collected.push(line.raw.slice(Math.min(blockIndent, lineIndent)));
      idx++;
    }
    let trailingBlanks = 0;
    while (collected.length > 0 && collected[collected.length - 1] === '') {
      collected.pop();
      trailingBlanks++;
    }
    let result;
    if (!folded) {
      result = collected.join('\n');
    } else {
      const paragraphs = [];
      let buf = [];
      for (const l of collected) {
        if (l === '') {
          if (buf.length > 0) {
            paragraphs.push(buf.join(' '));
            buf = [];
          }
          paragraphs.push('');
        } else {
          buf.push(l);
        }
      }
      if (buf.length > 0) paragraphs.push(buf.join(' '));
      result = paragraphs.join('\n').replace(/\n\n+/g, (m) => m.slice(0, m.length - 1) || '\n');
    }
    if (chomp === 'keep') result += '\n'.repeat(1 + trailingBlanks);
    else if (chomp === 'clip' && collected.length > 0) result += '\n';
    return result;
  }

  function parseNode(minIndent) {
    skipEmpty();
    if (idx >= lines.length || lines[idx].indent < minIndent) return null;
    const line = lines[idx];
    if (line.text === '-' || line.text.startsWith('- ')) return parseSequence(line.indent);
    if (findUnquotedColon(line.text) !== -1) return parseMapping(line.indent);
    idx++;
    return parseFlowValue(line.text);
  }

  function parseSequence(seqIndent) {
    const arr = [];
    while (true) {
      skipEmpty();
      if (idx >= lines.length) break;
      const line = lines[idx];
      if (line.indent !== seqIndent) break;
      if (!(line.text === '-' || line.text.startsWith('- '))) break;
      const rest = line.text.slice(1).trimStart();
      if (rest === '') {
        idx++;
        arr.push(parseNode(seqIndent + 1));
        continue;
      }
      if (/^[|>][+-]?$/.test(rest)) {
        arr.push(parseBlockScalar(rest, seqIndent));
        continue;
      }
      const colonIdx = findUnquotedColon(rest);
      if (colonIdx !== -1 && !rest.startsWith('{') && !rest.startsWith('[')) {
        const obj = {};
        const key = String(parseFlowValue(rest.slice(0, colonIdx).trim()));
        const valRaw = rest.slice(colonIdx + 1).trim();
        const itemContentIndent = line.indent + (line.text.length - rest.length);
        if (valRaw === '') {
          idx++;
          skipEmpty();
          if (idx < lines.length && lines[idx].indent >= itemContentIndent) {
            if (
              lines[idx].indent > itemContentIndent ||
              lines[idx].text.startsWith('- ') ||
              lines[idx].text === '-'
            ) {
              obj[key] = parseNode(lines[idx].indent);
            } else {
              obj[key] = null;
            }
          } else {
            obj[key] = null;
          }
        } else if (/^[|>][+-]?$/.test(valRaw)) {
          obj[key] = parseBlockScalar(valRaw, itemContentIndent);
        } else {
          idx++;
          obj[key] = parseFlowValue(valRaw);
        }
        skipEmpty();
        if (
          idx < lines.length &&
          lines[idx].indent === itemContentIndent &&
          findUnquotedColon(lines[idx].text) !== -1
        ) {
          Object.assign(obj, parseMapping(itemContentIndent));
        }
        arr.push(obj);
      } else {
        idx++;
        arr.push(parseFlowValue(rest));
      }
    }
    return arr;
  }

  function parseMapping(mapIndent) {
    const obj = {};
    while (true) {
      skipEmpty();
      if (idx >= lines.length) break;
      const line = lines[idx];
      if (line.indent !== mapIndent) break;
      if (line.text === '-' || line.text.startsWith('- ')) break;
      const colonIdx = findUnquotedColon(line.text);
      if (colonIdx === -1) break;
      const key = String(parseFlowValue(line.text.slice(0, colonIdx).trim()));
      const valRaw = line.text.slice(colonIdx + 1).trim();
      if (valRaw === '') {
        idx++;
        skipEmpty();
        if (idx < lines.length) {
          const next = lines[idx];
          if (next.indent > mapIndent) obj[key] = parseNode(next.indent);
          else if (next.indent === mapIndent && (next.text === '-' || next.text.startsWith('- '))) {
            obj[key] = parseSequence(next.indent);
          } else obj[key] = null;
        } else obj[key] = null;
      } else if (/^[|>][+-]?$/.test(valRaw)) {
        obj[key] = parseBlockScalar(valRaw, mapIndent);
      } else {
        idx++;
        obj[key] = parseFlowValue(valRaw);
      }
    }
    return obj;
  }

  skipEmpty();
  if (idx >= lines.length) return {};
  const parsed = parseNode(lines[idx].indent);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

/**
 * Split a Markdown document into `{ hasFrontmatter, frontmatter, body, raw }`.
 */
export function parseFrontmatter(content) {
  const raw = String(content || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const fmMatch = raw.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!fmMatch) return { raw, hasFrontmatter: false, frontmatter: {}, body: raw };
  let frontmatter = {};
  try {
    frontmatter = parseYaml(fmMatch[1]);
  } catch {
    frontmatter = {};
  }
  return { raw, hasFrontmatter: true, frontmatter, body: raw.slice(fmMatch[0].length) };
}