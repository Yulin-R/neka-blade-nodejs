// 检查源码语法、模块导入、页面资源和Markdown链接，拒绝未分类的src根文件。
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const root = process.cwd();
const errors = [];
const skip = new Set(['node_modules', '.git', 'evidence', 'before-src']);
async function scan(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (skip.has(e.name)) {
      continue;
    }
    const file = path.join(dir, e.name);
    if (e.isDirectory()) {
      out.push(...(await scan(file)));
    } else {
      out.push(file);
    }
  }
  return out;
}
const files = (await scan(root)).filter(
  (f) =>
    ['src', 'tests', 'scripts', 'docs', 'assets'].some((d) =>
      f.startsWith(path.join(root, d) + path.sep),
    ) || ['index.html', 'README.md', 'server.mjs'].includes(path.relative(root, f)),
);
const exists = async (f) => !!(await stat(f).catch(() => null));
let js = 0;
let imports = 0;
let links = 0;
for (const f of files) {
  const ext = path.extname(f);
  const relative = path.relative(root, f);
  if (['.js', '.mjs'].includes(ext)) {
    js++;
    const s = await readFile(f, 'utf8');
    const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    if (r.status) {
      errors.push(relative + ': ' + r.stderr.trim());
    }
    const modules = [
      ...s.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"]([^'"\n]+)['"]/g),
    ].map((m) => m[1]);
    for (const m of modules) {
      if (m.startsWith('.') || m.startsWith('/')) {
        imports++;
        const to = m.startsWith('/')
          ? path.resolve(root, '.' + m)
          : path.resolve(path.dirname(f), m);
        if (!(await exists(to))) {
          errors.push(`${relative}: missing import ${m}`);
        }
      }
    }
  } else if (ext === '.md') {
    const s = (await readFile(f, 'utf8')).replace(/```[\s\S]*?```/g, '');
    for (const m of s.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const url = m[1].replace(/^<|>$/g, '').split('#')[0];
      if (!url || /^(https?:|mailto:|app:)/.test(url)) {
        continue;
      }
      links++;
      const to = path.resolve(path.dirname(f), decodeURIComponent(url));
      if (!(await exists(to))) {
        errors.push(`${relative}: missing link ${url}`);
      }
    }
  }
}
// 包括模型目录旁的独立HTML，防止预览资源或同目录模块迁移后断链。
for (const file of files.filter((f) => path.extname(f) === '.html')) {
  const html = await readFile(file, 'utf8');
  const references = [
    ...[...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map((m) => m[1]),
    ...[...html.matchAll(/\bimport\s*\(\s*['"]([^'"\n]+)['"]/g)].map((m) => m[1]),
  ];
  for (const reference of references) {
    if (/^(https?:|data:|#)/.test(reference)) continue;
    const target = reference.startsWith('/')
      ? path.resolve(root, '.' + reference)
      : path.resolve(path.dirname(file), reference);
    if (!(await exists(target))) {
      errors.push(path.relative(root, file) + ': missing ' + reference);
    }
  }
}
const top = (await readdir(path.join(root, 'src'), { withFileTypes: true })).filter((e) =>
  e.isFile(),
);
if (top.length) {
  errors.push('src根目录仍有未分类文件：' + top.map((e) => e.name).join(', '));
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(JSON.stringify({ scripts: js, imports, documentLinks: links, result: 'passed' }));
