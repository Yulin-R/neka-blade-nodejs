import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const root = new URL('../../', import.meta.url);
const output = new URL('../../evidence/model-preview/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1100 },
  deviceScaleFactor: 1,
});
const errors = [];
const checks = [];
let expectError = false;
page.on('pageerror', (e) => {
  if (!expectError) {
    errors.push(e.message);
  }
});
page.on('response', (r) => {
  if (r.status() >= 400) {
    errors.push(r.status() + ' ' + r.url());
  }
});
async function ready(path) {
  await page.goto('http://127.0.0.1:4173/' + path);
  await page.waitForSelector('html[data-preview-ready=true]');
  if (!path.includes('watch=0')) {
    await page.waitForFunction(() =>
      document.getElementById('sync-status').textContent.includes('个源文件'),
    );
  }
}
const pixels = () => page.locator('#weapon-canvas').evaluate((c) => c.toDataURL());
async function check(name, fn) {
  await fn();
  checks.push(name);
  console.log('PASS ' + name);
}
const weapon = new URL('src/weapons/blade/blade-visual.js', root);
const tools = new URL('src/characters/shared/character-model-tools.js', root);
const originalWeapon = await readFile(weapon, 'utf8');
const originalTools = await readFile(tools, 'utf8');
// 拦截本次测试页的源码响应，模拟保存；不改写任何游戏模型文件。
let servedWeapon = originalWeapon;
let servedTools = originalTools;
await page.route('**/src/weapons/blade/blade-visual.js', (route) =>
  route.fulfill({ status: 200, contentType: 'text/javascript', body: servedWeapon }),
);
await page.route('**/src/characters/shared/character-model-tools.js', (route) =>
  route.fulfill({ status: 200, contentType: 'text/javascript', body: servedTools }),
);
try {
  await check('12个独立入口加载且无资源错误', async () => {
    for (const path of [
      'src/preview/index.html',
      'src/weapons/preview.html',
      'src/characters/preview.html',
      ...['blade', 'glaive', 'rapier', 'hammer', 'bow', 'staff'].map(
        (id) => `src/weapons/${id}/preview.html`,
      ),
      ...['wanderer', 'warden', 'mystic'].map((id) => `src/characters/${id}/preview.html`),
    ]) {
      await ready(path);
    }
  });
  await check('选择动作、帧数、左右朝向与武器，播放暂停和单步生效', async () => {
    await ready('src/characters/mystic/preview.html');
    await page.locator('#weapon').selectOption('hammer');
    await page.locator('#action').selectOption('heavy');
    await page.locator('#frame').fill('40');
    await page.locator('#direction').selectOption('-1');
    assert.equal(await page.locator('#frame-label').textContent(), '40 / 83 帧');
    await page.locator('#next-frame').click();
    assert.equal(await page.locator('#frame').inputValue(), '41');
    await page.locator('#previous-frame').click();
    assert.equal(await page.locator('#frame').inputValue(), '40');
    await page.locator('#play').click();
    await page.waitForTimeout(150);
    await page.locator('#play').click();
    assert.notEqual(await page.locator('#frame').inputValue(), '40');
    assert.equal(await page.locator('#character').isDisabled(), true);
    await page.screenshot({
      path: fileURLToPath(new URL('人物动作预览.png', output)),
      fullPage: true,
    });
  });
  await check('预览武器像素与直接调用源绘制函数一致', async () => {
    await ready('src/weapons/rapier/preview.html?watch=0');
    const equal = await page.evaluate(async () => {
      const { drawWeapon } = await import('/src/weapons/rapier/rapier-visual.js');
      const { heroPose } = await import('/src/characters/characters-visual-index.js');
      const canvas = document.getElementById('weapon-canvas');
      const a = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      const b = document.createElement('canvas');
      b.width = canvas.width;
      b.height = canvas.height;
      const c = b.getContext('2d');
      const x = Math.round(b.width * 0.45);
      const y = Math.round(b.height * 0.55);
      c.fillStyle = '#1c2d35';
      c.fillRect(0, 0, b.width, b.height);
      c.strokeStyle = '#718c8c';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, y + 0.5);
      c.lineTo(b.width, y + 0.5);
      c.stroke();
      const pose = heroPose(
        { weapon: 'rapier', character: 'wanderer', dir: 1, x: 0, vx: 0, vy: 0, grounded: true },
        0,
      );
      c.save();
      c.translate(x, y);
      c.scale(4, 4);
      c.rotate(pose.sword);
      drawWeapon(c, pose);
      c.restore();
      c.strokeStyle = '#edc985';
      c.beginPath();
      c.moveTo(x - 5, y);
      c.lineTo(x + 5, y);
      c.moveTo(x, y - 5);
      c.lineTo(x, y + 5);
      c.stroke();
      const pixels = c.getImageData(0, 0, b.width, b.height).data;
      return a.data.every((v, i) => v === pixels[i]);
    });
    assert.equal(equal, true);
  });
  await check('保存武器源文件后自动重载，像素更新并保留设置', async () => {
    await ready('src/weapons/blade/preview.html');
    await page.locator('#character').selectOption('warden');
    await page.locator('#action').selectOption('heavy');
    await page.locator('#frame').fill('20');
    await page.locator('#direction').selectOption('-1');
    const before = await pixels();
    const loaded = page.waitForEvent('load');
    servedWeapon = originalWeapon.replaceAll('#d2dce0', '#ff00ff');
    await loaded;
    await page.waitForSelector('html[data-preview-ready=true]');
    assert.notEqual(await pixels(), before);
    assert.equal(await page.locator('#character').inputValue(), 'warden');
    assert.equal(await page.locator('#frame').inputValue(), '20');
    assert.equal(await page.locator('#direction').inputValue(), '-1');
    const reload = page.waitForEvent('load');
    servedWeapon = originalWeapon;
    await reload;
    await page.waitForSelector('html[data-preview-ready=true]');
    assert.equal(await pixels(), before);
    await page.screenshot({
      path: fileURLToPath(new URL('武器源码预览.png', output)),
      fullPage: true,
    });
  });
  await check('共享人物依赖更新后自动同步', async () => {
    await ready('src/characters/mystic/preview.html');
    const before = await page.locator('#character-canvas').evaluate((c) => c.toDataURL());
    const loaded = page.waitForEvent('load');
    servedTools = originalTools.replace("eye: '#82ced7'", "eye: '#ff00ff'");
    await loaded;
    await page.waitForSelector('html[data-preview-ready=true]');
    assert.notEqual(await page.locator('#character-canvas').evaluate((c) => c.toDataURL()), before);
    const reload = page.waitForEvent('load');
    servedTools = originalTools;
    await reload;
    await page.waitForSelector('html[data-preview-ready=true]');
  });
  await check('模型临时语法错误修复后预览自动恢复', async () => {
    await ready('src/weapons/blade/preview.html');
    expectError = true;
    const loaded = page.waitForEvent('load');
    servedWeapon = originalWeapon + '\nexport const = ;\n';
    await loaded;
    await page.waitForSelector('#preview-error');
    const reload = page.waitForEvent('load');
    servedWeapon = originalWeapon;
    await reload;
    await page.waitForSelector('html[data-preview-ready=true]');
    expectError = false;
  });
  await check('自动同步可关闭与手动重载，游戏存档不被写入', async () => {
    await page.evaluate(() =>
      localStorage.setItem('forestbound-collection-v1', 'preview-sentinel'),
    );
    await ready('src/weapons/bow/preview.html');
    assert.equal(
      await page.evaluate(() => localStorage.getItem('forestbound-collection-v1')),
      'preview-sentinel',
    );
    await page.locator('#watch-source').uncheck();
    assert.match(await page.locator('#sync-status').textContent(), /暂停/);
    const loaded = page.waitForEvent('load');
    await page.locator('#refresh-source').click();
    await loaded;
    await page.waitForSelector('html[data-preview-ready=true]');
    assert.equal(await page.locator('#watch-source').isChecked(), false);
  });
  await check('桌面总览与390px窄屏没有页面横向溢出', async () => {
    await ready('src/preview/index.html');
    assert.equal(await page.locator('.model-card').count(), 9);
    await page.screenshot({ path: fileURLToPath(new URL('模型总览.png', output)), fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await ready('src/weapons/bow/preview.html');
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.equal(fits, true);
    await page.screenshot({ path: fileURLToPath(new URL('窄屏预览.png', output)), fullPage: true });
  });
  assert.deepEqual(errors, []);
  await writeFile(
    new URL('验证结果.json', output),
    JSON.stringify({ checks, errors, sourceFilesUntouched: true }, null, 2),
  );
} finally {
  servedWeapon = originalWeapon;
  servedTools = originalTools;
  await browser.close();
}
