const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  { pathToFileURL } = require("url"),
  assert = require("assert/strict");
(async () => {
  const b = await chromium.launch({
    headless: true,
    ...(process.env.BBTK_BROWSER
      ? { executablePath: process.env.BBTK_BROWSER }
      : {}),
  });
  try {
    const p = await b.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.goto(pathToFileURL(path.resolve("dist/index.html")).href);
    await p.waitForFunction(() => document.body.dataset.ready === "true");
    await p.evaluate(() => {
      paused = true;
      world = new BBTKCore.World(D);
      openWardrobe();
    });
    const button = p.locator('[data-outfit="132"] button');
    assert.match(await button.textContent(), /0\/4/);
    assert(await button.isDisabled());
    await p.evaluate(() => {
      for (const badge of D.sourceRules.badges.slice(0, -1))
        world.addItem(badge.id);
      renderWardrobe();
    });
    assert.match(await button.textContent(), /3\/4/);
    assert(await button.isDisabled());
    const before = await p.evaluate(() => world.trainerOutfit());
    await p.evaluate(() => {
      world.gymBattle = { name: "Erika", team: [], index: 0 };
      world.nextGymOpponent();
      renderWardrobe();
    });
    assert.equal(await button.textContent(), "Mặc");
    assert.equal(await p.evaluate(() => world.trainerOutfit()), before);
    await p.locator("#wardrobeMale").tap();
    await button.tap();
    assert.equal(await p.evaluate(() => world.trainerOutfit()), 1014);
    await p.locator("#wardrobeFemale").tap();
    await button.tap();
    assert.equal(await p.evaluate(() => world.trainerOutfit()), 1015);
    assert(await p.locator('[data-outfit="111"] button').isDisabled());
    await p.screenshot({ path: "test-results/gym-master-owner-rule.png" });
    await p.locator("#closeWardrobe").tap();
    await p.reload();
    await p.waitForFunction(() => document.body.dataset.ready === "true");
    assert.equal(await p.evaluate(() => world.trainerOutfit()), 1015);
    assert.equal(await p.evaluate(() => world.storageValue(132)), 1);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.evaluate(() => openWardrobe());
    const rect = await p.locator("#wardrobeDialog").boundingBox();
    assert(
      rect.x >= 0 &&
        rect.y >= 0 &&
        rect.x + rect.width <= 391 &&
        rect.y + rect.height <= 845,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS actual last-GYM reward enables owner outfit, real touch equip both sexes, unchanged other gates, save1 reload and portrait bounds",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
