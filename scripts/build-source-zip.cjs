/**
 * scripts/build-source-zip.cjs
 *
 * Builds public/source.zip — a COMPLETE snapshot of the project.
 * Run with:  node scripts/build-source-zip.cjs
 *
 * Included:
 *   src/**         — every file (TypeScript, CSS, d.ts, etc.)
 *   supabase/**    — all edge functions + ALL migration SQL files + config.toml
 *   public/        — manifest.json, sw.js, favicon.png
 *   Root files     — package.json, tsconfig*, vite.config*, tailwind,
 *                    postcss, biome, components.json, index.html,
 *                    README.md, .gitignore, pnpm-lock.yaml,
 *                    pnpm-workspace.yaml, sgconfig.yml
 *   scripts/       — this build script itself
 */
'use strict';

const JSZip = require('jszip');
const fs    = require('fs');
const path  = require('path');

const ROOT    = path.resolve(__dirname, '..');
const OUT     = path.join(ROOT, 'public', 'source.zip');
const VERSION = 'v56';
const FOLDER  = `xyz-automobiles-${VERSION}`;

// ── helpers ──────────────────────────────────────────────────────────────────
/** Recursively collect files, skipping node_modules / dist / .git / source.zip itself */
function walk(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', '.supabase'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, results);
    } else {
      // skip the ZIP we're about to create (avoid self-inclusion)
      if (full !== OUT) results.push(full);
    }
  }
  return results;
}

function rel(full) {
  return path.relative(ROOT, full).replace(/\\/g, '/');
}

// ── collect ───────────────────────────────────────────────────────────────────
const files = new Set();

// 1. Everything in src/
walk(path.join(ROOT, 'src')).forEach(f => files.add(f));

// 2. Everything in supabase/ (functions + migrations + config.toml)
walk(path.join(ROOT, 'supabase')).forEach(f => files.add(f));

// 3. scripts/ (this file + any future helpers)
walk(path.join(ROOT, 'scripts')).forEach(f => files.add(f));

// 4. public/ static assets
for (const name of ['manifest.json', 'sw.js', 'favicon.png']) {
  const full = path.join(ROOT, 'public', name);
  if (fs.existsSync(full)) files.add(full);
}

// 5. Root config / project files
const ROOT_FILES = [
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'index.html',
  'vite.config.ts',
  'vite.config.dev.ts',
  'tailwind.config.js',
  'postcss.config.js',
  'biome.json',
  'components.json',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.node.json',
  'tsconfig.check.json',
  'sgconfig.yml',
  'README.md',
  '.gitignore',
];
for (const name of ROOT_FILES) {
  const full = path.join(ROOT, name);
  if (fs.existsSync(full)) files.add(full);
}

// ── build zip ─────────────────────────────────────────────────────────────────
const zip    = new JSZip();
const folder = zip.folder(FOLDER);

const now  = new Date();
const meta = {
  version:     VERSION,
  generated:   now.toISOString(),
  totalFiles:  files.size,
  description: 'XYZ Automobiles — Complete Source Code',
  includes: [
    'src/**  (all TypeScript / TSX / CSS / d.ts)',
    'supabase/functions/**  (edge functions)',
    'supabase/migrations/**  (all SQL migrations)',
    'supabase/config.toml',
    'scripts/**',
    'public/manifest.json, sw.js, favicon.png',
    'Root: package.json, tsconfig*, vite.config*, tailwind, postcss, biome, index.html, README, .gitignore',
  ],
};
folder.file('BUILD-INFO.json', JSON.stringify(meta, null, 2));

let count = 0;
const skipped = [];
for (const full of files) {
  try {
    const content = fs.readFileSync(full);
    const zipPath = rel(full);
    folder.file(zipPath, content);
    count++;
  } catch (e) {
    skipped.push(rel(full) + ' — ' + e.message);
  }
}

if (skipped.length) {
  console.warn('Skipped files:');
  skipped.forEach(s => console.warn('  SKIP', s));
}

console.log(`\nPackaging ${count} files into ${path.relative(ROOT, OUT)}…`);

zip.generateAsync({
  type: 'nodebuffer',
  compression: 'DEFLATE',
  compressionOptions: { level: 6 },
}).then(buf => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, buf);
  const kb  = (buf.length / 1024).toFixed(1);
  const mb  = (buf.length / 1048576).toFixed(2);
  console.log(`✓  ${path.relative(ROOT, OUT)}  —  ${kb} KB (${mb} MB), ${count} files`);
}).catch(err => {
  console.error('✗ ZIP build failed:', err.message);
  process.exit(1);
});
