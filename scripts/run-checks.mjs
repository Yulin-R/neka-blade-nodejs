// 递归发现单元/浏览器测试并执行，证据输出到本地evidence目录。
import { readdir, mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
async function scan(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      out.push(...(await scan(dir + '/' + e.name)));
    } else {
      out.push(dir + '/' + e.name);
    }
  }
  return out;
}
await mkdir('evidence', { recursive: true });
const mode = process.argv[2] || 'unit';
const files = [...(await scan('src')), ...(await scan('tests'))]
  .filter((f) =>
    mode === 'unit'
      ? f.endsWith('.test.mjs')
      : f.endsWith('-browser.mjs') || f.endsWith('/browser.mjs'),
  )
  .sort();
if (mode === 'unit') {
  const r = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
for (const f of files) {
  console.log('Checking ' + f);
  const r = spawnSync(process.execPath, [f], { stdio: 'inherit' });
  if (r.status) {
    process.exit(r.status);
  }
}
console.log('All ' + files.length + ' browser suites passed.');
