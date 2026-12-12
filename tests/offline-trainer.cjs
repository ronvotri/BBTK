'use strict';
const a=require('node:assert/strict'),{pathTo}=require('../src/offline-trainer.js');
const rows=['.....','..#..','..#..','.....','.....'];
let r=pathTo(rows,{x:1,y:1},{x:3,y:1},p=>p.x===3&&p.y===0);a.deepEqual(r,{type:'move',dx:0,dy:-1});
a.equal(pathTo(['.#.','###','.#.'],{x:0,y:0},{x:2,y:0},p=>p.x===2&&p.y===2),null);
a.equal(pathTo(['...','...','...'],{x:0,y:0},{x:1,y:0},p=>p.x===0&&p.y===0),null);
console.log('PASS OFFLINE_TRAINER_PATH walls, occupied tile and unreachable goal');
