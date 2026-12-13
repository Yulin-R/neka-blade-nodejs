import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const checks = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text());
  }
});
const ready = async () => {
  await page.goto('http://127.0.0.1:4173/?test=1&debug=0');
  await page.waitForFunction(() => !!window.__neka);
};
const check = async (name, fn) => {
  await fn();
  checks.push(name);
  console.log('PASS ' + name);
};
async function press(code) {
  await page.keyboard.down(code);
  await page.evaluate(() => {
    const t = window.__neka;
    t.advance(1, t.input.read());
    t.input.consume();
  });
  await page.keyboard.up(code);
}
try {
  await ready();
  await check('三职业被动各二选一，F技能分别5/3/3项，选择解释与消耗即时更新', async () => {
    await page.locator('#camp-open').click();
    for (const [id, count] of [
      ['wanderer', 5],
      ['warden', 3],
      ['mystic', 3],
    ]) {
      await page.locator(`[data-character=${id}]`).click();
      assert.equal(await page.locator('#passive-select option').count(), 2);
      assert.equal(await page.locator('#skill-slot-1 option').count(), count);
    }
    await page.locator('#passive-select').selectOption('arcaneLoop');
    await page.locator('#skill-slot-1').selectOption('starField');
    assert.match(await page.locator('#character-passive').textContent(), /15%/);
    assert.match(await page.locator('.skill-description.equipped').textContent(), /40专注 · 6.8秒/);
    assert.equal(await page.locator('#skill-slot-0').count(), 0);
    await page.screenshot({ path: 'evidence/skills-camp.png' });
    await page.locator('#camp-close').click();
    await ready();
    await page.locator('#camp-open').click();
    assert.equal(await page.locator('#passive-select').inputValue(), 'arcaneLoop');
    assert.equal(await page.locator('#skill-slot-1').inputValue(), 'starField');
  });
  await check('真实E不耗专注、无技能事件；真实F生成领域，按住不重复，暂停冻结', async () => {
    await page.locator('#camp-close').click();
    await page.locator('#training-start').click();
    const before = await page.evaluate(() => window.__neka.game.player.focus);
    await press('KeyE');
    assert.equal(await page.evaluate(() => window.__neka.game.player.focus), before);
    assert.equal(await page.evaluate(() => window.__neka.game.skillFields.length), 0);
    assert.equal(await page.locator('#focus-ability').getAttribute('aria-disabled'), 'true');
    await page.keyboard.down('KeyF');
    await page.evaluate(() => {
      const t = window.__neka;
      for (let i = 0; i < 20; i++) {
        t.advance(1, t.input.read());
      }
      t.input.consume();
    });
    await page.keyboard.up('KeyF');
    assert.equal(await page.evaluate(() => window.__neka.game.log.actions.starField), 1);
    assert.equal(await page.locator('#skill2-name').textContent(), '星域');
    const paused = await page.evaluate(() => {
      const g = window.__neka.game;
      g.paused = true;
      const before = JSON.stringify({
        frame: g.frame,
        fields: g.skillFields,
        cd: g.player.skillCds,
      });
      g.tick();
      return (
        before === JSON.stringify({ frame: g.frame, fields: g.skillFields, cd: g.player.skillCds })
      );
    });
    assert.equal(paused, true);
    await page.screenshot({ path: 'evidence/skills-field.png' });
  });
  await check('所有主动与被动组合可绘制，重复绘制不改变战斗状态', async () => {
    const result = await page.evaluate(async () => {
      const { CHARACTERS } = await import('/src/characters/characters-index.js');
      const { Game } = await import('/src/combat/combat-controller.js');
      const r = window.__neka.renderer;
      let count = 0;
      for (const [character, c] of Object.entries(CHARACTERS)) {
        for (const passive of c.passives) {
          for (const skill of c.skills) {
            const g = new Game({ character, characterConfig: { passive, skill } });
            g.player.focus = 100;
            g.player.guard = 1;
            g.castSkill(1);
            const before = JSON.stringify(g);
            r.draw(g, 0);
            const first = r.canvas.toDataURL();
            r.draw(g, 0);
            if (before !== JSON.stringify(g) || first !== r.canvas.toDataURL()) {
              throw Error('绘制改变模拟');
            }
            count++;
          }
        }
      }
      return count;
    });
    assert.equal(result, 22);
  });
  await check('旧双槽档迁移保留原F，三职业独立保存，720p下拉框可操作', async () => {
    await page.evaluate(() =>
      localStorage.setItem(
        'forestbound-collection-v1',
        JSON.stringify({
          version: 2,
          collection: { glaive: { rare: 250 } },
          characters: {
            wanderer: { points: 8, talents: ['flow'], skills: ['focus', 'bladeWave'] },
            mystic: { skills: ['starburst', 'frost'] },
          },
        }),
      ),
    );
    await ready();
    await page.locator('#camp-open').click();
    assert.equal(await page.locator('#skill-slot-1').inputValue(), 'bladeWave');
    await page.locator('#passive-select').selectOption('drifter');
    await page.locator('[data-character=mystic]').click();
    assert.equal(await page.locator('#skill-slot-1').inputValue(), 'starField');
    await page.locator('[data-character=wanderer]').click();
    assert.equal(await page.locator('#passive-select').inputValue(), 'drifter');
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.locator('#passive-select').scrollIntoViewIfNeeded();
    await page.locator('#passive-select').selectOption('roamingHeart');
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
    );
    await page.screenshot({ path: 'evidence/skills-camp-720p.png' });
  });
  assert.deepEqual(errors, []);
  await writeFile('evidence/skills-browser.json', JSON.stringify({ checks, errors }, null, 2));
} finally {
  await browser.close();
}
