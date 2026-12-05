"use strict";

// Route QA, not a fresh-player balance test: one legal Lorelei start,
// level-100 team and ordinary healing supplies are explicit fixtures.
// Search omits monsters and models source on-use ladders. Execution restores
// real actors/data and uses move/cast/toggleSummon/useMapAction without warps.
// The accelerated clock uses <=250ms substeps for each actual walking duration. Keyboard/touch frame QA lives
// separately in local-route-commerce-browser.cjs.

const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  assert = require("assert/strict"),
  { pathToFileURL } = require("url");

(async () => {
  const b = await chromium.launch({
    headless: true,
    ...(process.env.BBTK_BROWSER
      ? { executablePath: process.env.BBTK_BROWSER }
      : {}),
  });
  try {
    const p = await b.newPage();
    const pageErrors = [];
    p.on("pageerror", (e) => pageErrors.push(String(e)));
    await p.exposeFunction("shipProgress", (r) =>
      console.log(JSON.stringify(r)),
    );
    await p.goto(pathToFileURL(path.resolve("dist/index.html")).href);
    await p.waitForFunction(() => document.body.dataset.ready === "true");
    const result = await p.evaluate(async () => {
      paused = true;
      let checks = 0,
        casts = 0,
        defeated = 0,
        walked = 0,
        recalls = 0;
      const check = (v, n) => {
        checks++;
        if (!v) throw Error(n);
      };
      const w = new BBTKCore.World(D);
      world = w;
      w.random = () => 0.5;
      w.team[0].key = "charizard";
      w.team[0].level = 100;
      while (w.team.length < 6) w.givePokemon("charizard", 100);
      const revive = Object.values(D.itemCatalog).find(
        (i) => i.kind === "revive",
      ).id;
      w.addItem(2270, 100);
      w.addItem(2275, 100);
      w.addItem(revive, 100);
      const lorelei = w.npcs.find((n) => n.id === "campaign-lorelei");
      await D.world.around(lorelei.x, lorelei.y, lorelei.z);
      const approach = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]
        .map(([dx, dy]) => ({
          x: lorelei.x + dx,
          y: lorelei.y + dy,
          z: lorelei.z,
        }))
        .find(
          (p) =>
            w.canWalk(p.x, p.y, p.z) &&
            !w.occupiedNpc(p.x, p.y, p.z) &&
            w.lineOfSight(p, lorelei),
        );
      Object.assign(w.player, approach);
      w.placePet();
      check(
        w.campaignAction(lorelei.id, "lorelei-start"),
        "accept real Lorelei quest",
      );
      const additions = {},
        up = [1386, 3678, 5543, 8599, 10035];
      for (const [k, items] of Object.entries(D.content.mapItems)) {
        const item = items.find((i) =>
          [430, 1368, 1369, 1386, 3678, 5543, 8580, 8599, 10035].includes(
            i.sid,
          ),
        );
        if (
          !item ||
          ([1368, 1369].includes(item.sid) && item.aid !== 100) ||
          D.world.pack.transitions[k] ||
          D.fieldActions.stairs[k]
        )
          continue;
        const [x, y, z] = k.split(",").map(Number),
          destinations = up.includes(item.sid)
            ? [
                [x, y + 1, z - 1],
                [x, y - 1, z - 1],
              ]
            : [[x, y, z + 1]];
        for (const dest of destinations) {
          await D.world.around(...dest);
          if (w.canWalk(...dest) && !w.occupiedNpc(...dest)) {
            additions[k] = { destination: dest, serverId: item.sid };
            break;
          }
        }
      }

      async function plan(id) {
        const original = w.data,
          wild = w.wild;
        w.data = {
          ...D,
          fieldActions: {
            ...D.fieldActions,
            stairs: { ...D.fieldActions.stairs, ...additions },
          },
        };
        w.wild = [];
        try {
          return await w.planNearestService("heal", {
            npcId: id,
            limit: 200000,
          });
        } finally {
          w.data = original;
          w.wild = wild;
        }
      }

      function recover() {
        if (w.team[w.active].hp <= 0) w.useBagItem(revive, w.active);
        if (
          Object.values(w.team[w.active].statuses || {}).some(
            (s) => s.remaining > 0,
          )
        )
          w.useBagItem(2275, w.active);
        if (w.team[w.active].hp < 55 && w.potionReadyAt <= w.clock)
          w.useBagItem(2270, w.active);
      }

      async function fight(enemy) {
        check(w.selectTarget(enemy.id), "manually select blocking Pokémon");
        let ticks = 0;
        while (enemy.alive && ticks++ < 2400) {
          recover();
          if (!w.pendingCast) {
            const choices = w
              .activeMoves()
              .map((m, slot) => ({ m, slot }))
              .filter(
                ({ m, slot }) =>
                  m.kind === "damage" && w.cooldownLeft(slot) <= 0,
              )
              .sort((a, b) => (b.m.distance || 1) - (a.m.distance || 1));
            if (choices.length && w.cast(choices[0].slot)) casts++;
          }
          w.tick(250);
          if (enemy.alive && ticks % 80 === 0) {
            w.toggleSummon();
            w.toggleSummon();
            recalls++;
            check(
              w.selectTarget(enemy.id),
              "reselect blocker after ordinary recall",
            );
          }
        }
        check(
          !enemy.alive,
          "blocking Pokémon defeated by real skills " +
            JSON.stringify({
              name: enemy.name,
              enemy,
              player: w.player,
              pet: w.pet,
              active: w.active,
              member: w.team[w.active],
              target: w.target?.id,
              safePlayer: w.safe(w.player),
              safePet: w.safe(w.pet),
              safeEnemy: w.safe(enemy),
              events: w.events.slice(-5),
            }),
        );
        defeated++;
        w.cancelTarget();
      }

      function advanceWalkStep(){let left=w.player.stepDuration||BBTKCore.STEP_MS;while(left>0){const dt=Math.min(250,left);w.tick(dt);left-=dt;}}

      async function step(s) {
        await D.world.around(s.x, s.y, s.z);
        const key = [s.x, s.y, s.z].join(",");
        for (let retry = 0; retry < 30; retry++) {
          recover();
          const dx = s.x - w.player.x,
            dy = s.y - w.player.y,
            points = [[s.x, s.y]];
          if (dx && dy)
            points.push(
              [w.player.x + dx, w.player.y],
              [w.player.x, w.player.y + dy],
            );
          const enemy = w.wild.find(
            (e) =>
              e.alive &&
              e.z === w.player.z &&
              points.some(([x, y]) => e.x === x && e.y === y),
          );
          if (enemy) {
            await fight(enemy);
            continue;
          }
          let ok;
          if (additions[key] && s.destination)
            ok = await w.useMapAction(w.mapActionAt(s.x, s.y, s.z));
          else ok = w.move(dx, dy);
          while (w.travelling) await new Promise((r) => setTimeout(r, 0));
          const expected = s.destination || [s.x, s.y, s.z];
          if (
            ok &&
            w.player.x === expected[0] &&
            w.player.y === expected[1] &&
            w.player.z === expected[2]
          ) {
            walked++;
            advanceWalkStep();
            if (walked % 100 === 0)
              await shipProgress({
                walked,
                casts,
                defeated,
                pos: [w.player.x, w.player.y, w.player.z],
              });
            return;
          }
          throw Error(
            "Actual route blocked " +
              JSON.stringify({
                s,
                player: w.player,
                events: w.events.slice(-3),
                walkable: w.canWalk(s.x, s.y, s.z, w.player),
                terrain: w.terrainAt(s.x, s.y, s.z),
                tile: w.tileAt(s.x, s.y, s.z),
                npc: w.npcs
                  .filter((n) => n.z === s.z && n.x === s.x && n.y === s.y)
                  .map((n) => n.name),
                wild: w.wild
                  .filter(
                    (e) => e.alive && e.z === s.z && e.x === s.x && e.y === s.y,
                  )
                  .map((e) => ({ name: e.name, id: e.id })),
                travel: w.travelState(),
                summoned: w.summoned,
                status: w.team[w.active].statuses,
              }),
          );
        }
        throw Error("Repeated live obstruction");
      }
      const legs = [];

      async function walk(id) {
        const route = await plan(id);
        check(!!route, "geometry route with manual source ladders " + id);
        for (const s of route.steps) await step(s);
        legs.push({
          id,
          steps: route.steps.length,
          reached: [w.player.x,w.player.y,w.player.z],
          stairs: route.steps
            .filter((s) => s.destination)
            .map((s) => ({
              from: [s.x, s.y, s.z],
              to: s.destination,
              onUse: !!additions[[s.x, s.y, s.z].join(",")],
            })),
        });
        return route;
      }
      await walk("campaign-jimmy");
      check(
        w.campaignAction("campaign-jimmy", "jimmy-start"),
        "accept Jimmy objective",
      );
      const pos = D.mapChestSource.quests.find((q) => q.uid === 50013)
        .placements[0].pos;
      w.npcs.push({
        id: "qa-ship",
        name: "QA goal only",
        x: pos[0],
        y: pos[1],
        z: pos[2],
      });
      await walk("qa-ship");
      w.npcs = w.npcs.filter((n) => n.id !== "qa-ship");
      const ref = w.mapActionAt(...pos),
        tail = w.findPathFrom(
          w.player,
          ...pos,
          5000,
          (x, y) => Math.max(Math.abs(x - pos[0]), Math.abs(y - pos[1])) <= 1,
        );
      for (const [x, y] of tail) await step({ x, y, z: pos[2] });
      check(
        (await w.useMapAction(ref)) && w.storageValue(50013) === 2,
        "real chest reached and opened after combat route",
      );
      await walk("campaign-jimmy");
      check(
        w.campaignAction("campaign-jimmy", "jimmy-report"),
        "return and report to Jimmy",
      );
      await walk("campaign-lorelei");
      const xp = w.storyState().trainerXp;
      check(
        w.campaignAction(lorelei.id, "lorelei-reward") &&
          w.storageValue(50013) === 4 &&
          w.storyState().trainerXp === xp + 80000,
        "walked chain grants Dive and80000EXP",
      );
      check(
        !w.campaignAction(lorelei.id, "lorelei-reward") &&
          w.storyState().trainerXp === xp + 80000,
        "one-time source reward",
      );
      const reload = new BBTKCore.World(
        D,
        JSON.parse(JSON.stringify(w.save())),
      );
      check(
        reload.storageValue(50013) === 4 &&
          reload.storyState().trainerXp === xp + 80000,
        "completed chain survives save1 reload",
      );
      return {
        checks,
        walked,
        casts,
        defeated,
        recalls,
        legs,
        chestApproachSteps: tail.length,
        initialApproachFixture: true,
        levelAndSuppliesFixture: true,
        geometryIgnoresMonstersButMovementDoesNot: true,
        manualStairsAreSourceOnUseActions: true,
        forcedDamage: false,
        forcedEndpointRelocation: false,
        acceleratedClock: true,
        castCounterOnlyImmediateSuccesses: true,
        physicalPhone: false,
      };
    });
    assert(result.defeated > 0);
    assert.deepEqual(result.legs.map(l=>l.id),['campaign-jimmy','qa-ship','campaign-jimmy','campaign-lorelei']);
    assert.equal(result.walked,result.legs.reduce((n,l)=>n+l.steps,0)+result.chestApproachSteps,'Every planned route/chest step was actually walked');
    assert(result.legs.every(l=>Array.isArray(l.reached)&&l.reached.length===3),'Each full route has a real reached endpoint');
    assert(result.legs.some(l=>l.stairs.length>0),'Actual source floor transitions were traversed');
    assert.deepEqual(pageErrors, []);
    result.pageErrors = pageErrors;
    fs.writeFileSync(
      "test-results/ship-route-qa.json",
      JSON.stringify(result, null, 2),
    );
    console.log("SHIP " + JSON.stringify(result));
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
