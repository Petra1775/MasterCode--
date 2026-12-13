import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const problems = [];
const scanned = new Set();

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['.git', 'node_modules', '.vercel'].includes(entry.name)) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.isFile() && fullPath.endsWith('.js')) scanned.add(fullPath);
  }
}

function label(file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function checkPath(fromFile, specifier) {
  const clean = specifier.split(/[?#]/, 1)[0];
  const target = path.resolve(path.dirname(fromFile), clean);
  const relative = path.relative(root, target);
  if (relative.startsWith(`..${path.sep}`) || relative === '..' || path.isAbsolute(relative)) {
    return { error: `local path escapes project: ${specifier}` };
  }
  let current = root;
  for (const segment of relative.split(path.sep).filter(Boolean)) {
    let entries;
    try { entries = fs.readdirSync(current); }
    catch { return { error: `cannot read path for ${specifier}` }; }
    if (entries.includes(segment)) current = path.join(current, segment);
    else {
      const caseMatch = entries.find(name => name.toLowerCase() === segment.toLowerCase());
      return { error: caseMatch
        ? `filename case mismatch: requested ${segment}, actual ${caseMatch}`
        : `module not found: ${specifier}` };
    }
  }
  if (!fs.statSync(current).isFile()) return { error: `module is not a file: ${specifier}` };
  return { target: current };
}

function cleanSource(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|\s)\/\/.*$/gm, '$1 ');
}

function exportedNames(file, seen = new Set()) {
  if (seen.has(file)) return new Set();
  seen.add(file);
  const source = cleanSource(fs.readFileSync(file, 'utf8'));
  const names = new Set();
  for (const match of source.matchAll(/\bexport\s+(?:async\s+)?(?:function|class|const|let|var)\s+([\w$]+)/g)) names.add(match[1]);
  for (const match of source.matchAll(/\bexport\s*\{([^}]+)\}(?:\s*from\s*(['"])([^'"]+)\2)?/g)) {
    const reexport = match[3] ? checkPath(file, match[3]) : null;
    const fromNames = reexport?.target ? exportedNames(reexport.target, seen) : null;
    for (const raw of match[1].split(',')) {
      const parts = raw.trim().split(/\s+as\s+/);
      const sourceName = parts[0]?.trim();
      const exportedName = (parts[1] || parts[0] || '').trim();
      if (exportedName && (!fromNames || fromNames.has(sourceName))) names.add(exportedName);
    }
  }
  for (const match of source.matchAll(/\bexport\s*\*\s*from\s*(['"])([^'"]+)\1/g)) {
    const reexport = checkPath(file, match[2]);
    if (reexport.target) for (const name of exportedNames(reexport.target, seen)) names.add(name);
  }
  return names;
}

function namedImports(clause) {
  const braces = clause.match(/\{([^}]*)\}/s)?.[1];
  if (!braces) return [];
  return braces.split(',').map(part => part.trim().split(/\s+as\s+/)[0].trim()).filter(Boolean);
}

function checkSource(fromFile, rawSource) {
  const source = cleanSource(rawSource);
  // Covers named-only and default-plus-named static imports, including multiline clauses.
  for (const match of source.matchAll(/\bimport\s+([\s\S]*?)\s+from\s*(['"])([^'"]+)\2/g)) {
    const names = namedImports(match[1]);
    const specifier = match[3];
    if (!names.length || !specifier.startsWith('.')) continue;
    const result = checkPath(fromFile, specifier);
    if (result.error) {
      problems.push(`${label(fromFile)}: ${result.error}`);
      continue;
    }
    const exports = exportedNames(result.target);
    for (const name of names) {
      if (name !== 'type' && !exports.has(name)) problems.push(`${label(fromFile)}: ${name} is not exported by ${label(result.target)}`);
    }
  }
  // Dynamic local imports (including index.html's auth bootstrap) need an existing target too.
  for (const match of source.matchAll(/\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g)) {
    if (!match[2].startsWith('.')) continue;
    const result = checkPath(fromFile, match[2]);
    if (result.error) problems.push(`${label(fromFile)}: ${result.error}`);
  }
}

walk(path.join(root, 'src'));
for (const file of scanned) checkSource(file, fs.readFileSync(file, 'utf8'));

const htmlPath = path.join(root, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
for (const script of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
  const specifier = script[1].match(/\bsrc\s*=\s*['"]([^'"]+)['"]/i)?.[1];
  if (specifier?.startsWith('.')) {
    const result = checkPath(htmlPath, specifier);
    if (result.error) problems.push(`index.html: ${result.error}`);
    else if (specifier.split(/[?#]/, 1)[0].endsWith('.js')) {
      scanned.add(result.target);
      checkSource(result.target, fs.readFileSync(result.target, 'utf8'));
    }
  }
  if (script[2].trim()) checkSource(htmlPath, script[2]);
}

if (problems.length) {
  console.error(`Import check found ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exitCode = 1;
} else {
  console.log('Import check passed: no missing local modules or named exports.');
}
