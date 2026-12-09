const assert=require('node:assert/strict'),{read,pick}=require('../src/gamepad-input.js');
const pad=(extra={})=>({index:0,id:'Android Gamepad',mapping:'',connected:true,axes:[0,0,0,0],buttons:Array(17).fill(0),...extra});
const p=pad();assert(read(p).usable);assert(!read(p).standard);p.axes=[1,-1,.5,-.5];p.buttons[0]=1;assert.deepEqual(read(p).axes,p.axes);assert(read(p).buttons[0],'Legacy numeric button');
const android=pad({axes:[.5,0,-1,.4,-.3,-1]});assert.deepEqual(read(android,'android6').axes,[.5,0,.4,-.3]);assert(!read(android,'android6').buttons[6]);android.axes[5]=1;assert(read(android,'android6').buttons[7],'Analog trigger on Android six-axis profile');
const inferred=pad({id:'Android six-axis fixture',axes:[0,0,-1,0,0,-1]});assert.equal(read(inferred).profile,'android6');inferred.axes=[0,0,1,.4,.2,1];assert.deepEqual(read(inferred).axes,[0,0,.4,.2],'Auto detection survives trigger press and fresh Gamepad snapshots');assert.deepEqual(read(inferred,'direct').axes,[0,0,1,.4],'Explicit direct profile overrides inferred axes');
assert.deepEqual(read(pad({axes:[0,0,.6,0,0,-.4]}),'android25').axes,[0,0,.6,-.4]);
const hats=pad({axes:[0,0,0,0,0,0,1,-1]});assert(read(hats).buttons[12]);assert(read(hats).buttons[15]);assert(!read(hats).buttons[13]);
const standard=pad({mapping:'standard',axes:[0,0,.5,.2,1,1,1,1]});assert.deepEqual(read(standard,'android6').axes,[0,0,.5,.2]);assert(!read(standard,'android6').buttons[7],'Standard devices never reinterpret stick axes as triggers');assert(!read(standard).buttons[12],'Standard D-pad does not read raw hat axes');
assert.deepEqual(read(pad({axes:[NaN,Infinity,2,-2]})).axes,[0,0,1,-1]);assert(!read(pad({connected:false})).usable);assert(!read({}).usable);assert(read(pad({connected:undefined})).usable);
const idle=pad({id:'Idle virtual pad'}),active=pad({index:1,id:'RG Cube',axes:[1,0,0,0]});assert.equal(pick([null,idle,active],0,'auto',.22),active,'An idle first/virtual controller cannot monopolize input');idle.buttons[0]=1;assert.equal(pick([idle,active],0,'auto',.22),idle,'Keep actively used current controller');assert.equal(pick([null,pad({connected:false})],0,'auto',.22),null);
console.log('PASS standard and mapping-empty Android pads, numeric buttons, selectable right sticks/analog triggers, hat D-pad, finite axes and active device selection');

for(const [id,rest,lt,rt,mode]of [
 ['raw6',[0,0,-1,0,0,-1],2,5,'android6'],
 ['raw8',[0,0,-1,0,0,-1,0,0],2,5,'android6'],
 ['raw25six',[0,0,0,-1,-1,0],3,4,'android25'],
 ['raw25eight',[0,0,0,-1,-1,0,0,0],3,4,'android25']]){
 const device=pad({id,axes:rest.slice()});assert.equal(read(device).profile,mode);assert(!read(device).buttons[6]&&!read(device).buttons[7],'Rest must not arm a layer');
 device.axes[lt]=-.6;device.axes[rt]=-.6;assert(read(device).buttons[6]&&read(device).buttons[7],'20% bipolar triggers must arm both layers '+id);assert.deepEqual(read(device).axes,[0,0,0,0],'Triggers cannot move either stick '+id);
 device.axes[lt]=-.84;assert(read(device).buttons[6],'Hold hysteresis at8%');device.axes[lt]=-.94;assert(!read(device).buttons[6],'Release at3%');device.axes[lt]=-.84;assert(!read(device).buttons[6],'Noise at8% cannot start a new press');device.axes=rest.slice();for(const index of mode==='android6'?[3,4]:[2,5])device.axes[index]=-1;assert.equal(read(device).profile,mode,'Moving the right stick cannot change a learned trigger layout');
}
const shallow=pad({id:'standard shallow triggers',mapping:'standard'});shallow.buttons[6]={pressed:false,value:.2};shallow.buttons[7]={pressed:false,value:.2};assert(read(shallow).buttons[6]&&read(shallow).buttons[7]);shallow.buttons[0]={pressed:false,value:.2};assert(!read(shallow).buttons[0],'Face-button threshold remains unchanged');
const zero=pad({id:'explicit zero-rest',axes:[0,0,0,0,0,0]});assert(!read(zero,'android6').buttons[6]);zero.axes[2]=.2;assert(read(zero,'android6').buttons[6],'Explicit zero-rest trigger');assert.deepEqual(read(zero,'android6').axes,[0,0,0,0]);
console.log('PASS shallow/hysteretic button triggers, six/eight-axis Android2/5 and3/4 bipolar triggers, zero-rest explicit profile and independent sticks');

// A selected pad is normalized once, not read repeatedly during device selection.
{const {pickSample}=require('../src/gamepad-input.js');let reads=0;const p=pad({mapping:'standard',id:'single-sample fixture'});Object.defineProperty(p,'axes',{get(){reads++;return [0,0,0,0];}});const s=pickSample([p],0,'auto',.22);assert.strictEqual(s.pad,p);assert(s.input.usable);assert.deepEqual(s.input.axes,[0,0,0,0]);assert(reads<=4,'Repeated device normalization '+reads);}
