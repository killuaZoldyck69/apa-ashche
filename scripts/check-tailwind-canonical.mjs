import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { __unstable__loadDesignSystem } from 'tailwindcss';

const DEFAULT_ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DEFAULT_CSS_REL = 'packages/client/src/index.css';
const DEFAULT_SRC_REL = 'packages/client/src';

const SKIPPED_JSX_ATTRS = new Set([
  'd',
  'points',
  'viewBox',
  'fill',
  'stroke',
  'strokeWidth',
  'strokeDasharray',
  'strokeLinecap',
  'strokeLinejoin',
  'transform',
  'href',
  'src',
  'id',
  'key',
  'role',
  'title',
  'placeholder',
  'alt',
  'name',
  'type',
  'fontFamily',
  'preserveAspectRatio',
  'clipPath',
  'filter',
  'mask',
  'markerEnd',
  'markerStart',
  'patternUnits',
  'gradientUnits',
  'gradientTransform',
  'target',
  'rel',
  'autoComplete',
  'inputMode',
  'accept',
  'method',
  'action',
  'for',
  'htmlFor',
  'xmlns',
  'style',
]);

async function fileExists(filePath) {
  try {
    await readFile(filePath, 'utf8');
    return true;
  } catch {
    return false;
  }
}

async function resolveTailwindCssPath(rootDir) {
  const candidates = [
    path.join(rootDir, 'node_modules', 'tailwindcss', 'index.css'),
    path.join(rootDir, 'packages', 'client', 'node_modules', 'tailwindcss', 'index.css'),
  ];
  for (const candidate of candidates) {
    if (await fileExists(candidate)) {
      return candidate;
    }
  }
  throw new Error(`Unable to locate tailwindcss/index.css from ${rootDir}`);
}

async function loadProjectDesignSystem(rootDir, cssRel = DEFAULT_CSS_REL) {
  const cssPath = path.join(rootDir, cssRel);
  const cssContent = await readFile(cssPath, 'utf8');
  const tailwindIndexPath = await resolveTailwindCssPath(rootDir);

  return __unstable__loadDesignSystem(cssContent, {
    base: path.dirname(cssPath),
    loadStylesheet: async (id, base) => {
      if (id === 'tailwindcss') {
        return {
          path: tailwindIndexPath,
          base: path.dirname(tailwindIndexPath),
          content: await readFile(tailwindIndexPath, 'utf8'),
        };
      }
      const resolved = path.resolve(base, id);
      return {
        path: resolved,
        base: path.dirname(resolved),
        content: await readFile(resolved, 'utf8'),
      };
    },
  });
}

async function walkSourceFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkSourceFiles(fullPath)));
    } else if (
      entry.isFile() &&
      (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) &&
      !entry.name.endsWith('.test.ts') &&
      !entry.name.endsWith('.test.tsx') &&
      !entry.name.endsWith('.d.ts')
    ) {
      files.push(fullPath);
    }
  }
  return files;
}

function buildLineStarts(source) {
  const starts = [0];
  for (let i = 0; i < source.length; i++) {
    if (source.charCodeAt(i) === 10) {
      starts.push(i + 1);
    }
  }
  return starts;
}

function offsetToLineCol(lineStarts, offset) {
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lineStarts[mid] <= offset) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  const lineIdx = Math.max(0, hi);
  return { line: lineIdx + 1, col: offset - lineStarts[lineIdx] + 1 };
}

function isIdentChar(ch) {
  return /[A-Za-z0-9_$-]/.test(ch);
}

function skipWhitespace(source, i) {
  while (i < source.length && /\s/.test(source[i])) i++;
  return i;
}

/**
 * Find the matching closing brace index for '{' at openIdx inside JS/TS expression code.
 */
function findMatchingBrace(source, openIdx) {
  let i = openIdx + 1;
  let depth = 1;
  while (i < source.length && depth > 0) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      while (i < source.length) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '`') {
      i = skipTemplateLiteral(source, i);
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }
  return depth === 0 ? i - 1 : source.length;
}

function skipTemplateLiteral(source, openIdx) {
  let i = openIdx + 1;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '$' && source[i + 1] === '{') {
      const close = findMatchingBrace(source, i + 1);
      i = close + 1;
      continue;
    }
    if (ch === '`') {
      return i + 1;
    }
    i++;
  }
  return source.length;
}

/**
 * Collect string literal and template chunk spans within a pure JS/TS expression slice [start, end).
 */
function extractExpressionStringSpans(source, start, end, out) {
  let i = start;
  while (i < end) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < end && source[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < end && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const contentStart = i + 1;
      i++;
      while (i < end) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          out.push({ start: contentStart, end: i, isTemplate: false, touchesBefore: false, touchesAfter: false });
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '`') {
      i = extractTemplateSpans(source, i, end, out);
      continue;
    }
    i++;
  }
}

function extractTemplateSpans(source, openIdx, limit, out) {
  let i = openIdx + 1;
  let chunkStart = i;
  let touchesBefore = false;

  while (i < limit) {
    const ch = source[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '$' && source[i + 1] === '{') {
      if (i > chunkStart) {
        out.push({
          start: chunkStart,
          end: i,
          isTemplate: true,
          touchesBefore,
          touchesAfter: true,
        });
      }
      const close = findMatchingBrace(source, i + 1);
      // Recurse into interpolation expressions (e.g. `${active ? 'border-[4px]' : 'border-[2px]'}`)
      extractExpressionStringSpans(source, i + 2, Math.min(close, limit), out);
      i = close + 1;
      chunkStart = i;
      touchesBefore = true;
      continue;
    }
    if (ch === '`') {
      if (i > chunkStart) {
        out.push({
          start: chunkStart,
          end: i,
          isTemplate: true,
          touchesBefore,
          touchesAfter: false,
        });
      }
      return i + 1;
    }
    i++;
  }
  return i;
}

function isInRanges(ranges, pos) {
  for (const r of ranges) {
    if (pos >= r.start && pos < r.end) return true;
  }
  return false;
}

/**
 * Find ranges that must never be scanned for Tailwind class tokens:
 * - <style>...</style> blocks
 * - style={...} JSX attributes
 * - skipped JSX attributes (d, points, viewBox, fill, stroke, aria-*, data-*, etc.)
 * - import/export ... from '...' module specifiers
 * - comments (// and /* ... *\/)
 */
function findExcludedRanges(source) {
  const excluded = [];

  // <style>...</style> blocks (including <style>{`...`}</style>)
  const styleTagRe = /<style\b[^>]*>[\s\S]*?<\/style>/g;
  for (const m of source.matchAll(styleTagRe)) {
    excluded.push({ start: m.index, end: m.index + m[0].length });
  }

  // JSX attributes to skip: name="..." / name='...' / name={...}
  const attrRe = /\b([A-Za-z][A-Za-z0-9_-]*)\s*=/g;
  for (const m of source.matchAll(attrRe)) {
    const name = m[1];
    const shouldSkip =
      SKIPPED_JSX_ATTRS.has(name) ||
      name.startsWith('aria-') ||
      name.startsWith('data-') ||
      name === 'className'; // handled explicitly with full expression parser
    if (!shouldSkip) continue;

    // Ensure it's not preceded by '.', which would be a property access (e.g. ctx.fillStyle)
    const prevIdx = m.index - 1;
    if (prevIdx >= 0 && source[prevIdx] === '.') continue;

    const valStart = skipWhitespace(source, m.index + m[0].length);
    if (valStart >= source.length) continue;
    const ch = source[valStart];
    if (ch === '{') {
      // Only skip style={...} and skipped JSX attrs; className={...} is scanned separately
      const close = findMatchingBrace(source, valStart);
      if (name !== 'className') {
        excluded.push({ start: valStart, end: close + 1 });
      }
    } else if (ch === '"' || ch === "'") {
      const quote = ch;
      let i = valStart + 1;
      while (i < source.length) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      if (name !== 'className') {
        excluded.push({ start: valStart, end: i });
      }
    }
  }

  // import / export ... from '...'
  const importRe = /\b(?:import|export)\s+(?:[\s\S]*?\s+from\s+)?['"][^'"]+['"]/g;
  for (const m of source.matchAll(importRe)) {
    excluded.push({ start: m.index, end: m.index + m[0].length });
  }

  return excluded;
}

/**
 * Extract all safe class-string candidate spans from a .tsx or .ts file.
 */
function extractCandidateSpans(source) {
  const spans = [];
  const covered = [];
  const excluded = findExcludedRanges(source);

  // 1) All explicit JSX className="..." / className='...' / className={...}
  const classAttrRe = /\bclassName\s*=/g;
  for (const m of source.matchAll(classAttrRe)) {
    if (isInRanges(excluded, m.index)) continue;
    const prevIdx = m.index - 1;
    if (prevIdx >= 0 && source[prevIdx] === '.') continue;

    const valStart = skipWhitespace(source, m.index + m[0].length);
    if (valStart >= source.length) continue;
    const ch = source[valStart];

    if (ch === '"' || ch === "'") {
      const quote = ch;
      let i = valStart + 1;
      while (i < source.length) {
        if (source[i] === '\\') {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          spans.push({ start: valStart + 1, end: i, isTemplate: false, touchesBefore: false, touchesAfter: false, fromClassName: true });
          covered.push({ start: valStart, end: i + 1 });
          break;
        }
        i++;
      }
    } else if (ch === '{') {
      const close = findMatchingBrace(source, valStart);
      extractExpressionStringSpans(source, valStart + 1, close, spans);
      covered.push({ start: valStart, end: close + 1 });
    }
  }

  // 2) Secondary pass: single-line JS string literals & template literals in code contexts
  //    (catches helper class constants, theme maps, badge class records outside className={...})
  const allExcluded = [...excluded, ...covered];
  const helperNameRe = /(?:class|cls|classes|badge|tone|accent|theme|variant|pill|bg|border|ring|header|chip|wrap|card|panel|button|btn|style|row|cell|dot|bar|tab|modal|toast|banner|status|color|label)/i;

  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    // Skip comments
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < source.length && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    if (isInRanges(allExcluded, i)) {
      i++;
      continue;
    }

    if (ch === '"' || ch === "'") {
      // Must be preceded (ignoring whitespace) by a JS expression starter so JSX apostrophes are ignored
      let p = i - 1;
      while (p >= 0 && (source[p] === ' ' || source[p] === '\t')) p--;
      const prevChar = p >= 0 ? source[p] : '';
      const validPrev = prevChar === '=' || prevChar === ':' || prevChar === '?' || prevChar === '(' || prevChar === '[' || prevChar === ',' || prevChar === '+' || prevChar === '|' || prevChar === '&';

      const quote = ch;
      const contentStart = i + 1;
      let j = contentStart;
      let hasNewline = false;
      let closed = false;
      while (j < source.length) {
        if (source[j] === '\n') {
          hasNewline = true;
          break;
        }
        if (source[j] === '\\') {
          j += 2;
          continue;
        }
        if (source[j] === quote) {
          closed = true;
          break;
        }
        j++;
      }

      if (validPrev && closed && !hasNewline) {
        // Also ensure we are not inside a plain JS attribute like id="..." or foo="bar" inside JSX tag,
        // by verifying it's either a known class-like identifier before =/: or contains Tailwind syntax.
        const raw = source.slice(contentStart, j);
        const contextBefore = source.slice(Math.max(0, i - 60), i);
        const looksLikeClassVar = helperNameRe.test(contextBefore);
        const looksLikeTailwindBracket = /\[[^\]]+\]/.test(raw) || /\bbg-gradient-to-/.test(raw);
        if ((looksLikeClassVar || looksLikeTailwindBracket) && !/[<>]/.test(raw.replace(/\[[^\]]*\]/g, ''))) {
          spans.push({ start: contentStart, end: j, isTemplate: false, touchesBefore: false, touchesAfter: false, fromClassName: false });
        }
      }

      i = closed ? j + 1 : i + 1;
      continue;
    }

    if (ch === '`') {
      let p = i - 1;
      while (p >= 0 && (source[p] === ' ' || source[p] === '\t' || source[p] === '\n' || source[p] === '\r')) p--;
      const prevChar = p >= 0 ? source[p] : '';
      const validPrev = prevChar === '=' || prevChar === ':' || prevChar === '?' || prevChar === '(' || prevChar === '[' || prevChar === ',' || prevChar === '+' || prevChar === '|' || prevChar === '&';
      const contextBefore = source.slice(Math.max(0, i - 80), i);
      const tempSpans = [];
      const endPos = extractTemplateSpans(source, i, source.length, tempSpans);
      if (validPrev && helperNameRe.test(contextBefore)) {
        for (const s of tempSpans) {
          if (!isInRanges(allExcluded, s.start)) {
            spans.push({ ...s, fromClassName: false });
          }
        }
      }
      i = endPos;
      continue;
    }

    i++;
  }

  // Deduplicate overlapping spans (prefer earlier/explicit className spans)
  const seen = new Set();
  const unique = [];
  for (const span of spans) {
    const key = `${span.start}:${span.end}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(span);
    }
  }
  return unique;
}

function shouldSkipToken(token, fromClassName) {
  if (!token) return true;
  // Non-ASCII (Bangla copy, emoji, typography)
  if (/[^\x20-\x7E]/.test(token)) return true;
  // URLs or paths
  if (token.includes('://') || token.startsWith('/') || token.startsWith('./') || token.startsWith('../')) return true;
  // Template syntax or obvious JS punctuation
  if (token.includes('${') || token.includes(';') || token.includes(',')) {
    // Allow CSS commas strictly inside arbitrary value brackets like bg-[radial-gradient(...)]
    const withoutBrackets = token.replace(/\[[^\]]*\]/g, '');
    if (token.includes('${') || token.includes(';') || withoutBrackets.includes(',')) return true;
  }
  // Ignore plain hex strings or single CSS values not prefixed by a utility
  if (!fromClassName && !token.includes('-') && !token.includes(':') && !token.includes('[')) return true;
  // Must look like a Tailwind utility token (allow CSS chars like , > + & = inside arbitrary brackets)
  if (!/^-?!?[a-z@][a-z0-9_.:/*%#()[\],>+&=~'"!-]*!?$/i.test(token)) return true;
  return false;
}

/**
 * Check (and optionally auto-fix) non-canonical Tailwind v4 classes across packages/client/src.
 */
export async function checkTailwindCanonical({
  rootDir = DEFAULT_ROOT_DIR,
  srcRel = DEFAULT_SRC_REL,
  cssRel = DEFAULT_CSS_REL,
  fix = false,
} = {}) {
  const ds = await loadProjectDesignSystem(rootDir, cssRel);
  const srcDir = path.join(rootDir, srcRel);
  const files = await walkSourceFiles(srcDir);

  const violations = [];
  const fixedByFile = new Map();
  let totalFixed = 0;

  for (const filePath of files) {
    const source = await readFile(filePath, 'utf8');
    const lineStarts = buildLineStarts(source);
    const spans = extractCandidateSpans(source);
    const replacements = [];
    const seenOffsets = new Set();

    for (const span of spans) {
      const text = source.slice(span.start, span.end);
      const tokenRe = /\S+/g;
      for (const m of text.matchAll(tokenRe)) {
        const token = m[0];
        const tokenStart = span.start + m.index;
        const tokenEnd = tokenStart + token.length;

        // Skip partial tokens glued directly onto a template `${...}` interpolation
        if (span.touchesBefore && m.index === 0) continue;
        if (span.touchesAfter && m.index + token.length === text.length) continue;

        if (seenOffsets.has(tokenStart)) continue;
        if (shouldSkipToken(token, span.fromClassName)) continue;

        // Ignore JS key-like / string words that aren't valid Tailwind candidates
        const [canonical] = ds.canonicalizeCandidates([token], { rem: 16 });
        if (!canonical || canonical === token) continue;

        // Extra safety for non-className strings: ensure token is a known Tailwind utility pattern
        if (!span.fromClassName && !token.includes('[') && !token.startsWith('bg-gradient-to-')) continue;

        seenOffsets.add(tokenStart);
        const { line, col } = offsetToLineCol(lineStarts, tokenStart);
        const relFile = path.relative(rootDir, filePath).replaceAll('\\', '/');

        violations.push({
          file: relFile,
          line,
          col,
          startOffset: tokenStart,
          endOffset: tokenEnd,
          original: token,
          canonical,
        });

        replacements.push({ start: tokenStart, end: tokenEnd, canonical });
      }
    }

    if (fix && replacements.length > 0) {
      replacements.sort((a, b) => b.start - a.start);
      let updated = source;
      for (const r of replacements) {
        updated = updated.slice(0, r.start) + r.canonical + updated.slice(r.end);
      }
      await writeFile(filePath, updated, 'utf8');
      const relFile = path.relative(rootDir, filePath).replaceAll('\\', '/');
      fixedByFile.set(relFile, replacements.length);
      totalFixed += replacements.length;
    }
  }

  return {
    filesScanned: files.length,
    violations,
    fixedByFile,
    totalFixed,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const fix = args.includes('--fix');
  const result = await checkTailwindCanonical({ fix });

  if (fix) {
    if (result.totalFixed === 0) {
      console.log(`Tailwind canonical check: 0 issues across ${result.filesScanned} files.`);
      return;
    }
    for (const [file, count] of [...result.fixedByFile.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      console.log(`FIXED ${count.toString().padStart(3)}  ${file}`);
    }
    console.log(`\nFixed ${result.totalFixed} non-canonical Tailwind v4 classes across ${result.fixedByFile.size} files.`);
    return;
  }

  if (result.violations.length === 0) {
    console.log(`Tailwind canonical check passed: 0 warnings across ${result.filesScanned} files.`);
    return;
  }

  for (const v of result.violations) {
    console.log(`${v.file}:${v.line}:${v.col}  ${v.original} -> ${v.canonical}`);
  }
  console.error(`\nFound ${result.violations.length} non-canonical Tailwind v4 class(es). Run: node scripts/check-tailwind-canonical.mjs --fix`);
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
