/* Existing gameplay suites explicitly enter the active character at startup.
 * Character-selection tests use Playwright directly and test the chooser itself.
 * This does not bypass production code or change world/save data.
 */
const playwright=require('playwright');
const type=Object.create(playwright.chromium);
const preparedPages=new WeakSet();
async function prepare(page){if(preparedPages.has(page))return page;preparedPages.add(page);await page.addInitScript(()=>{
 // Legacy regression fixtures keep ordinary random spawns; dedicated Shiny tests drive explicit outcomes.
 let shinyModule;Object.defineProperty(window,'BBTKShiny',{configurable:true,get:()=>shinyModule,set:value=>{shinyModule=value;if(value)value.random=()=>.5;}});
 const enter=()=>{const b=document.querySelector('#characterDialog[open] .characterCard[data-active="true"]');if(b){observer.disconnect();b.click();}};
 const observer=new MutationObserver(enter);observer.observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});enter();
});
 // setViewportSize updates the browser before the app's scheduled viewport RAF.
 // Measure stable UI only after the real CSS viewport has caught up; bounds stay strict.
 const setViewport=page.setViewportSize.bind(page);
 page.setViewportSize=async options=>{await setViewport(options);const ready=await page.evaluate(()=>document.body?.dataset.ready==='true'&&!!getComputedStyle(document.documentElement).getPropertyValue('--ui-width'));if(ready){await page.waitForFunction(()=>{const css=getComputedStyle(document.documentElement),v=window.visualViewport;return Math.abs(parseFloat(css.getPropertyValue('--ui-width'))-(v?.width||innerWidth))<1&&Math.abs(parseFloat(css.getPropertyValue('--ui-height'))-(v?.height||innerHeight))<1;});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));}};
 return page;}

type.launch=async function(...args){
 const browser=await playwright.chromium.launch(...args),newPage=browser.newPage.bind(browser),newContext=browser.newContext.bind(browser);
 browser.newPage=async(...args)=>prepare(await newPage(...args));
 browser.newContext=async(...args)=>{const context=await newContext(...args),make=context.newPage.bind(context);context.newPage=async(...args)=>prepare(await make(...args));return context;};
 return browser;
};
module.exports={...playwright,chromium:type};
