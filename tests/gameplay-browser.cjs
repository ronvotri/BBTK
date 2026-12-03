/* Existing gameplay suites explicitly enter the active character at startup.
 * Character-selection tests use Playwright directly and test the chooser itself.
 * This does not bypass production code or change world/save data.
 */
const playwright=require('playwright');
const type=Object.create(playwright.chromium);
async function prepare(page){await page.addInitScript(()=>{
 const enter=()=>{const b=document.querySelector('#characterDialog[open] .characterCard[data-active="true"]');if(b){observer.disconnect();b.click();}};
 const observer=new MutationObserver(enter);observer.observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});enter();
});return page;}
type.launch=async function(...args){
 const browser=await playwright.chromium.launch(...args),newPage=browser.newPage.bind(browser),newContext=browser.newContext.bind(browser);
 browser.newPage=async(...args)=>prepare(await newPage(...args));
 browser.newContext=async(...args)=>{const context=await newContext(...args),make=context.newPage.bind(context);context.newPage=async(...args)=>prepare(await make(...args));return context;};
 return browser;
};
module.exports={...playwright,chromium:type};
