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
    // Regression: preview names follow the selected sex, without granting ownership.
    const previewSave=await p.evaluate(()=>JSON.stringify(world.save()));
    await p.locator('#wardrobeFemale').tap();
    for(const [id,label]of [[137,'Cô Dâu'],[130,'Phù Thủy'],[131,'Miêu Nữ'],[124,'Malefic Lady']]){
      assert.equal(await p.locator('[data-outfit="'+id+'"] b').textContent(),label);
      assert.equal(await p.locator('[data-outfit="'+id+'"] canvas').getAttribute('aria-label'),label);
    }
    await p.locator('[data-outfit="137"]').screenshot({path:'test-results/wedding-bride-label.png'});
    await p.locator('#wardrobeMale').tap();
    for(const [id,label]of [[137,'Chú Rể'],[130,'Dracula'],[131,'Đầu Lâu'],[124,'Malefic Lord']])assert.equal(await p.locator('[data-outfit="'+id+'"] b').textContent(),label);
    assert.equal(await p.evaluate(()=>JSON.stringify(world.save())),previewSave,'Preview switches do not grant/equip/mutate save');
    assert(await p.locator('[data-outfit="137"] button').isDisabled(),'Wedding condition unchanged');
    // Explicitly owned fixture exercises the real equip buttons and original look IDs.
    await p.evaluate(()=>{world.storyState().storage[137]=1;renderWardrobe();});
    await p.locator('[data-outfit="137"] button').tap();
    assert.equal(await p.evaluate(()=>world.trainerOutfit()),964);
    await p.locator('#wardrobeFemale').tap();await p.locator('[data-outfit="137"] button').tap();
    assert.equal(await p.evaluate(()=>world.trainerOutfit()),965);
    assert.deepEqual(errors, []);
    console.log(
      "PASS actual last-GYM reward enables owner outfit, real touch equip both sexes, unchanged other gates, save1 reload, portrait bounds and sex-specific wedding/costume labels",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
