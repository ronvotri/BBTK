'use strict';
const { chromium } = require('./gameplay-browser.cjs');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

(async()=>{
  fs.mkdirSync('test-results',{recursive:true});
  const browser=await chromium.launch({headless:true,...(process.env.BBTK_BROWSER?{executablePath:process.env.BBTK_BROWSER}:{})});
  try {
    for (const touch of [false,true]) {
      const page=await browser.newPage({hasTouch:touch,isMobile:touch});
      await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
      await page.waitForFunction(()=>document.body.dataset.ready==='true'&&!$('characterDialog').open);
      const sizes=touch?[[390,844],[844,390],[640,640]]:[[1100,800],[1366,768],[1920,1080],[2560,1440]];
      for (const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        for(let count=1;count<=6;count++){
          const metrics=await page.evaluate(count=>{
            const team=world.team;
            try {
              world.team=Array.from({length:count},()=>({...team[0]}));
              openParty();
              const d=$('partyDialog'), box=d.getBoundingClientRect();
              for(const button of d.querySelectorAll('.partyMember')){
                const r=button.getBoundingClientRect(),img=button.querySelector('img').getBoundingClientRect();
                if(Math.abs(r.left+r.right-img.left-img.right)>1||Math.abs(r.top+r.bottom-img.top-img.bottom)>1)
                  throw Error('Portrait is not centered');
                if(Math.abs(r.width-img.width-8)>1||Math.abs(r.height-img.height-8)>1)
                  throw Error('Portrait must fill the entire area inside the HP ring');
              }
              const items=Array.from(d.querySelectorAll('.partyMember'),b=>b.getBoundingClientRect());
              return {count:items.length,scroll:d.scrollWidth-d.clientWidth,
                visible:items.every((r,i)=>r.left>=box.left&&r.right<=box.right&&r.top>=box.top&&r.bottom<=box.bottom&&
                  items.slice(0,i).every(t=>t.right<=r.left||t.bottom<=r.top))};
            } finally { world.team=team; }
          },count);
          assert.deepEqual(metrics,{count,scroll:0,visible:true},JSON.stringify({width,height,count,metrics}));
          if(width===1920&&[1,6].includes(count))await page.locator('#partyDialog').screenshot({path:'test-results/party-'+count+'.png'});
          await page.evaluate(()=>closeParty());
        }
      }
      await page.close();
    }
    console.log('PASS party picker 1–6 members at seven viewport sizes, no overlaps or clipping');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
