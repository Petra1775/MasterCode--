import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const problems = [];
const scanned = new Set();

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules' || entry.name === '.vercel') continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.isFile() && fullPath.endsWith('.js')) scanned.add(fullPath);
  }
}

function relativeLabel(file) {
  return path.relative(root, file).split(path.sep).join('/');
}

function checkExactPath(fromFile, specifier) {
  const cleanSpecifier = specifier.split(/[?#]/, 1)[0];
  const target = path.resolve(path.dirname(fromFile), cleanSpecifier);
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
      if (caseMatch) return { error: `filename case mismatch: requested ${segment}, actual ${caseMatch}` };
      return { error: `module not found: ${specifier}` };
    }
  }
  if (!fs.statSync(current).isFile()) return { error: `module is not a file: ${specifier}` };
  return { target: current };
}

function exportedNames(source) {
  const names = new Set();
  let hasDefault = false;
  for (const match of source.matchAll(/\bexport\s+(?:async\s+)?(?:function|class|const|let|var)\s+([\w$]+)/g)) names.add(match[1]);
  for (const match of source.matchAll(/\bexport\s*\{([^}]+)\}/g)) {
    for (const specifier of match[1].split(',')) {
      const parts = specifier.trim().split(/\s+as\s+/);
      if (parts[0]) names.add((parts[1] || parts[0]).trim());
    }
  }
  if (/\bexport\s+default\b/.test(source)) hasDefault = true;
  return { names, hasDefault };
}

function checkImports(fromFile, source) {
  for (const match of source.matchAll(/\bimport\s*\{([^}]+)\}\s*from\s*(['"])([^'"]+)\2/g)) {
    const specifier = match[3];
    if (!specifier.startsWith('.')) continue;
    const result = checkExactPath(fromFile, specifier);
    if (result.error) {
      problems.push(`${relativeLabel(fromFile)}: ${result.error}`);
      continue;
    }
    const exports = exportedNames(fs.readFileSync(result.target, 'utf8'));
    for (const imported of match[1].split(',')) {
      const name = imported.trim().split(/\s+as\s+/)[0].trim();
      if (name && name !== 'type' && !exports.names.has(name)) {
        problems.push(`${relativeLabel(fromFile)}: ${name} is not exported by ${relativeLabel(result.target)}`);
      }
    }
  }

  // Dynamic local imports are checked for file existence too (including index.html's auth bootstrap).
  for (const match of source.matchAll(/\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g)) {
    if (!match[2].startsWith('.')) continue;
    const result = checkExactPath(fromFile, match[2]);
    if (result.error) problems.push(`${relativeLabel(fromFile)}: ${result.error}`);
  }
}

walk(path.join(root, 'src'));
for (const file of scanned) checkImports(file, fs.readFileSync(file, 'utf8'));

const htmlPath = path.join(root, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
for (const script of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
  const src = script[1].match(/\bsrc\s*=\s*['"]([^'"]+)['"]/i)?.[1];
  if (src && src.startsWith('.')) {
    const result = checkExactPath(htmlPath, src);
    if (result.error) problems.push(`index.html: ${result.error}`);
    else if (src.split(/[?#]/, 1)[0].endsWith('.js')) {
      scanned.add(result.target);
      checkImports(result.target, fs.readFileSync(result.target, 'utf8'));
    }
  }
  if (script[2].trim()) checkImports(htmlPath, script[2]);
}

if (problems.length) {
  console.error(`Import check found ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`- ${problem}`);
  process.exitCode = 1;
} else {
  console.log('Import check passed: no missing local modules or named exports.');
}
