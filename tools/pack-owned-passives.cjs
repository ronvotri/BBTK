/* Source-only evidence for owned auto-cast migration. Never run archived Lua. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function loadSpells(root){
 const dir=path.join(root,'assets/source-spells'),manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')),enc=fs.readFileSync(path.join(dir,manifest.pack.file));
 assert.equal(sha(enc),manifest.pack.sha256,'Original spell archive integrity');
 const raw=z.gunzipSync(Buffer.from(enc.toString('ascii'),'base64'));assert.equal(sha(raw),manifest.pack.decodedSha256);
 return JSON.parse(raw).files;
}
// Exact reviewed spell bodies, including source condition and callback.
const reviewed=Object.freeze({
 sleeptalk:{sha256:'af39b6986c7fd8d52bf0d601b989b7fd911de6e71e7c7f6e2c022aa8da6cd2bb',condition:'sleep',dispatch:'special',innerChance:50},
 skystorm:{sha256:'7befbf70c870e40b05299d353cf5029a287882dfee147917ef12737dba599a9d',condition:'awake',dispatch:'timed',innerChance:35,helper:'dragon'},
 rage:{sha256:'075808588499276074d37d670abc7d8919d5b0f397e2adfc5108afaf48568bf3',condition:'awake',dispatch:'buff',innerChance:25,helper:'dragon'},
 defensecurl:{sha256:'8036683adfdc1af7fb3c5496f965409641eb985dfbe8f01663e707e9b1186f6d',condition:'awake',dispatch:'buff',innerChance:30,helper:'normal'},
 harden:{sha256:'0d75489f1e0efdb42ed6103141fc5ca182e35d4be77effd1308dc66793af478e',condition:'awake',dispatch:'buff',innerChance:30,helper:'normal'},
 calmmind:{sha256:'2117a246412661364227a4ad5ddda858acc10811d5682c0a016cdf6f273c491b',condition:'awake',dispatch:'buff',innerChance:25,helper:'psychic'},
 focus:{sha256:'cc7623392c61228f62008a277281af1263ab3da8575ece476bd84c58a5fa3d6e',condition:'awake',dispatch:'buff',innerChance:35,helper:'normal'},
 protect:{sha256:'7005330f8052b2da363addccba56dc9fbd6a2c80bc85af95887e92851b51a2b7',condition:'awake',dispatch:'buff',innerChance:40,helper:'normal'},
 reflect:{sha256:'a05bb9061b47ee586d45f3a41a311713d86a2b78fc4034f06a5d02597934cf4d',condition:'awake',dispatch:'buff',innerChance:50,helper:'psychic'},
 recover:{sha256:'f0e999098f86b742d5a887f70e310a6312e5f5eef1f417d05aeba5fa115e9798',condition:'injured',dispatch:'heal',innerChance:35,helper:'normal'},
 // Exact onCastSpell RNG gates; runtime shares existing active timeline/status implementation.
 furycutter:{sha256:'8f098a15be6e6d435913411fe4639eb573c862e43256bc6fdcd58956181165a6',condition:'awake',dispatch:'timed',innerChance:40,helper:'bug'},
 pinmissile:{sha256:'9d1b7fce0216be8c2e64e6f03188b95ac95e9578233ada092842c988b32f271f',condition:'awake',dispatch:'timed',innerChance:40,helper:'bug'},
 twister:{sha256:'1b3691e5a242baabc09f8a70cf38597959323b02891ec65b6bb21c2596b299e8',condition:'awake',dispatch:'timed',innerChance:30,helper:'dragon'},
 fireblast:{sha256:'498f7d8eab6eddf41e80719aa8191e5b56ca06a9fb58cf32ac214766a85a8eb9',condition:'awake',dispatch:'timed',innerChance:35,helper:'fire'},
 whirlwind:{sha256:'3aa1ccb9b8cc0c96d846bf304ccabeb971b00afa0445f5f086556f275eed3e50',condition:'awake',dispatch:'timed',innerChance:35,helper:'flying'},
 petaldance:{sha256:'098bf6d2182f5875f91280c051efe74513ef5676877adbb5bb862c97768cba71',condition:'awake',dispatch:'timed',innerChance:45,helper:'grass'},
 solarbeam:{sha256:'397cd5cae104567d322dc308e01bc10f9346a2b9b5eacb2f2c3c61eb29d4d323',condition:'awake',dispatch:'timed',innerChance:35,helper:'grass'},
 earthquake:{sha256:'1630a58221ab681c7fd24e148ed6c9117447cd89558decb55cbb86dc678e15ef',condition:'awake',dispatch:'timed',innerChance:30,helper:'ground'},
 blizzard:{sha256:'5e5defd633152152cc439d3b9e2998293a185a7676c6730549ff1b458ce54278',condition:'awake',dispatch:'timed',innerChance:35,helper:'ice'},
 poisongas:{sha256:'3f5e33cd1645b23164aca2131184dd84a9aa78aae036edbbf6939c9549e974d9',condition:'awake',dispatch:'timed',innerChance:30,helper:'poison'},
 rockslide:{sha256:'dc0545b46b4c925ceca0d581e4dbd178e97c0a5d4107dd68e1aef15adecb5417',condition:'awake',dispatch:'timed',innerChance:40,helper:'rock'},
 roar:{sha256:'9067d2f139f4a494d5152682678f5420791cd251ec3ee0d7af738ece09de5e01',condition:'awake',dispatch:'status',innerChance:35,helper:'normal'},
 poisonpowder:{sha256:'b3ccde2ff0ead3038659405cca7f6da697786a2850bab422f5e68a264805b008',condition:'awake',dispatch:'status',innerChance:30,helper:'poison'},
 // Fourth source-reviewed batch: existing timed/sequence active dispatch only.
 darkpulse:{sha256:'22bed4c9b6752c45beb66a0f8e611cf8d4d37473076a2d7f608426ea7ba54eae',condition:'awake',dispatch:'timed',innerChance:40,helper:'dark'},
 thunderbolt:{sha256:'9cd12834dbe7effb591c6fa10ba0255bb779b7a67c8127e551b7b341f1254c52',condition:'awake',dispatch:'timed',innerChance:40,helper:'electric'},
 flameburst:{sha256:'2d52f8bff31a3f9bc51b853fda52de33ff478c4e5481a79d67939ce272be18d8',condition:'awake',dispatch:'timed',innerChance:40,helper:'fire'},
 overheat:{sha256:'b9974d57ad97504ddc11555f9787490e3e56421242e75609a99f6afa3eebb1d8',condition:'awake',dispatch:'timed',innerChance:40,helper:'fire'},
 aeroblast:{sha256:'c4dcdc373b6ed2ed8c947d44f5227174372eac31d4efede3c9025ad8eb58c6ae',condition:'awake',dispatch:'timed',innerChance:35,helper:'flying'},
 gust:{sha256:'adfbfce53fb06d0cce5982ba59871f74245f46c47c61a8d00ecee3a39a7c1608',condition:'awake',dispatch:'timed',innerChance:40,helper:'flying'},
 bulletseed:{sha256:'94db54ba19805f9a0d658cd240d74703cae6b7132618e569e03fcf0251843f22',condition:'awake',dispatch:'timed',innerChance:40,helper:'grass'},
 bulldoze:{sha256:'de7dd12ff5876ca43dafcfa9543537c43991af8de80de302c609387b48aba455',condition:'awake',dispatch:'timed',innerChance:35,helper:'ground'},
 swift:{sha256:'183d198f29c038f98b8b63b229d9eed3a56fa0407b0c999d81fbb2396417bb63',condition:'awake',dispatch:'timed',innerChance:50,helper:'normal'},
 ancientpower:{sha256:'1f6206b715cae7d1f92c6482c77a2e609854ea7d55e042173a8477bf7ca468af',condition:'awake',dispatch:'timed',innerChance:45,helper:'rock'},
 rockblast:{sha256:'37d5dd0559a6ef9ee98cc0fa1ac6073a9195b9a9efa1620a56fb08fef2adacfc',condition:'awake',dispatch:'timed',innerChance:35,helper:'rock'},
 rocktomb:{sha256:'bd366182efc12315192f817c03348a3ae9632250f6991b876283ac0861afd8b7',condition:'awake',dispatch:'timed',innerChance:30,helper:'rock'},
 brine:{sha256:'78dbfab263d49c8a2ebe9cd05815615e072f63972461e9a2c2c0fad48f878871',condition:'awake',dispatch:'timed',innerChance:40,helper:'water'},
 bubblebeam:{sha256:'ae8f715aa4a43b629e49846799ed294a0d2b87145c746495fe45f4b30fd0b504',condition:'awake',dispatch:'timed',innerChance:50,helper:'water'},
 hydrocannon:{sha256:'21d9050a1a87a87001d990454492fefa77cff1e4b8da8eb39637ca95cd663e53',condition:'awake',dispatch:'timed',innerChance:45,helper:'water'},
 waterpulse:{sha256:'7dd8679cd47a2785844a5e42ca8ef7709c34b77d8537a2209041072e88cc7a6c',condition:'awake',dispatch:'timed',innerChance:50,helper:'water'},
 // Fifth source-reviewed batch: reuse existing timed/sequence and status dispatch only.
 discharge:{sha256:'0560a1e735fe215f7b31c088e65f2dcec52a52fc9c5490be17d942cdd3019b46',condition:'awake',dispatch:'timed',innerChance:35,helper:'electric'},
 focusblast:{sha256:'40a6672ad857299a77bc42ecb4f50557fd3277b30676435427882f759e16fd2b',condition:'awake',dispatch:'timed',innerChance:40,helper:'fighting'},
 multipunch:{sha256:'3f245b535b7dabacb6e8c456459ecf64ba366b8fd4e80e69dd583e34ad6a5a2e',condition:'awake',dispatch:'timed',innerChance:30,helper:'fighting'},
 triplekick:{sha256:'4007196f5bb07eea5af8f30dd98eff6af749f858ac31a34e33a600b549d85509',condition:'awake',dispatch:'timed',innerChance:45,helper:'fighting'},
 triplepunch:{sha256:'0790741cc9185aaccba694c04d6c5f8a9dd0dc2af516c9b08bc21b081826a5ef',condition:'awake',dispatch:'timed',innerChance:45,helper:'fighting'},
 vitalthrow:{sha256:'5e2543f7cb545d1780d383de2e8c7d1f7f3b767d5c4d2a2b87902ffba64edcc5',condition:'awake',dispatch:'timed',innerChance:35,helper:'fighting'},
 drillrun:{sha256:'5bf59918c34ce4f455f0164e971bc1f635a4d11c36f125f05e12d106b3edb988',condition:'awake',dispatch:'timed',innerChance:40,helper:'ground'},
 sandattack:{sha256:'0ad1c6e24722a2f7b68c43d01363567769eb15436506fa6e142989b780d92e21',condition:'awake',dispatch:'timed',innerChance:30,helper:'ground'},
 smokescreen:{sha256:'e84fb94cbf2baad13ee55676385fe6efebf705d4d7597f6e4d5e12de928be3fa',condition:'awake',dispatch:'timed',innerChance:50,helper:'ground'},
 doubleslap:{sha256:'60378f9d852968bdc2db6b19a669f24210c565e1262e07064dde5df23bfa6a75',condition:'awake',dispatch:'timed',innerChance:50,helper:'normal'},
 furyswipes:{sha256:'c44d2859db5220d2963b64dc3bdfbc306b8eb9e5b87d11b395a0cb0c960ec3ab',condition:'awake',dispatch:'timed',innerChance:50,helper:'normal'},
 venoshock:{sha256:'83d37e665d3030a37354e8ca2aa0013d3e3077438c76a607f98244b26279e9e8',condition:'awake',dispatch:'timed',innerChance:25,helper:'poison'},
 sing:{sha256:'cfdb35fd1865f4c07bbe2140a44e6a7a2e2c38ba1592d88a87345b707c81e389',condition:'awake',dispatch:'status',innerChance:35,helper:'normal'},
 hypnosis:{sha256:'f65d4c3f5a2f9f2edbee27d032075dc207872acb61b49504ea636a7a06bce7b7',condition:'awake',dispatch:'status',innerChance:30,helper:'psychic'},
 supersonic:{sha256:'271eb904b60bf6f3d3c7b50a21e1441349f601c3849f39e67a4df6ddafe50de0',condition:'awake',dispatch:'status',innerChance:30,helper:'normal'},
 lovelykiss:{sha256:'4410315832cea4a3055c838533e13dfaa7aafa9535a39ba4ca38139b56e05abb',condition:'awake',dispatch:'status',innerChance:30,helper:'normal'},
 // Sixth batch: explicit reviewed direct-damage source gates only.
 thundershock:{sha256:'0b7a0ad55182e3601e4627ebf8742c2629d697f735639bf33bf68dc246f39fb7',condition:'awake',dispatch:'direct',innerChance:50,helper:'electric'},
 quickattack:{sha256:'1edc349ded25f7c3e405531e219f010e770535f13e8574ab83454c09457e9a1d',condition:'awake',dispatch:'direct',innerChance:45,helper:'normal'},
 tackle:{sha256:'0e83f5f43d179e15d368af6ffca36773386125b52ae62256dd184164626715b4',condition:'awake',dispatch:'direct',innerChance:45,helper:'normal'},
 irontail:{sha256:'849293bd9cfa83daa5b1d68d4d554877d368ec1f142fbeed70abce9bbc570894',condition:'awake',dispatch:'direct',innerChance:45,helper:'normal'},
 metalclaw:{sha256:'618dde20292e66c903826e66eb8b1a599d6bffcee5adc7da9e07548e9785eb09',condition:'awake',dispatch:'direct',innerChance:50,helper:'steel'},
 crabhammer:{sha256:'b889e3c8def49d9402fb2515223da279e7123a006d84c494b516195d28318edf',condition:'awake',dispatch:'direct',innerChance:45,helper:'water'},
 watergun:{sha256:'6eeb66a15eb01e371d1492cce41a54d5c84cc800001ced93a339262277f3fca3',condition:'awake',dispatch:'direct',innerChance:40,helper:'water'},
 vinewhip:{sha256:'401434e22349b2b45b6ac7d495b71934d96affe822e53da13d338376905e196c',condition:'awake',dispatch:'direct',innerChance:45,helper:'grass'},
 supervines:{sha256:'2c7b08538f0f28cb1477be00ba6ee5f91bb64f5246d1afe17cae1119d89a51d3',condition:'awake',dispatch:'direct',innerChance:45,helper:'grass'},
 eggbomb:{sha256:'1a5fd55c0b30c77d0bbe135092a383f042ed3b145a2d5e0739ba197d26abf74e',condition:'awake',dispatch:'direct',innerChance:50,helper:'normal'},
 waterball:{sha256:'2a6c68f1392b8b252be0251da571355badbd4d5379db33a38d15d07ce4bb65fe',condition:'awake',dispatch:'direct',innerChance:45,helper:'water'},
 magnetbomb:{sha256:'f93a6d4cf796f833582da4eb388c44d4214824dd3fcec57fcc39a87084db5d19',condition:'awake',dispatch:'direct',innerChance:35,helper:'steel'},
 bulletpunch:{sha256:'ae60355103d0288a8e4fa2f2819b5b2c0594bd49ce53633d2f206585033054d5',condition:'awake',dispatch:'direct',innerChance:45,helper:'steel'},
 earthpower:{sha256:'b66c9ff87a5093d190261a4701ea7d190513f1fd09cfb94a359987e6b22fc008',condition:'awake',dispatch:'direct',innerChance:40,helper:'ground'},
 electroball:{sha256:'75b029a22da8ef2cd44048ed510f25aaf340480494039c91651737808efc589f',condition:'awake',dispatch:'direct',innerChance:35,helper:'electric'},
 fireball:{sha256:'a3fb2ca31b511aa63c5063c2da37e443ede8c6a7f0eb552b3dea55238adfc971',condition:'awake',dispatch:'direct',innerChance:45,helper:'fire'},
 flamethrower:{sha256:'a51d984a05b14eaebff4bc74432a1869f4a149aee8c872d767f6385821b57fa1',condition:'awake',dispatch:'direct',innerChance:45,helper:'fire'},
 icebeam:{sha256:'cd25b86638c30fe90364ec175683219b44c38931dbadb2f333d029a540090d41',condition:'awake',dispatch:'direct',innerChance:40,helper:'ice'},
 psybeam:{sha256:'20f98157035d241df9c03f7994e9882b9e5805eeb3078b115e0e5e6bddfd57c3',condition:'awake',dispatch:'direct',innerChance:40,helper:'psychic'},
 chargebeam:{sha256:'67c3b08cd37cbca5453358a9df2b5f0a35261ec96af8edf8c924b5f88161e1a1',condition:'awake',dispatch:'direct',innerChance:30,helper:'electric'},
 zapcannon:{sha256:'34df86f95bf8b2dbba6476d33daf73ec61bc3aae4dc2849816d66ae6d6b00235',condition:'awake',dispatch:'direct',innerChance:30,helper:'electric'},
 aurorabeam:{sha256:'a2ea7f308b9cec245e08e2b1283d6521a6fb1377f6ebe95ebdb5af97002a4516',condition:'awake',dispatch:'direct',innerChance:40,helper:'ice'},
 round:{sha256:'e10148545a076355b7ff16b5aaa9a5ab7615eeef6122fcd3ddc636cac2e6b54c',condition:'awake',dispatch:'direct',innerChance:40,helper:'normal'},
 dizzypunch:{sha256:'4cde5dbf120f2b2bf197167888eb3a073f59fff6cefd94a02c992cac29ca225a',condition:'awake',dispatch:'direct',innerChance:45,helper:'normal'},
 mudbomb:{sha256:'4ef846d70fe513364511e3a16eb6c603e4328eb68276f2364119fd3676ab3447',condition:'awake',dispatch:'direct',innerChance:35,helper:'ground'},
 // Seventh batch: existing shared handlers, no new or guessed trigger logic.
 wingattack:{sha256:'21ef606ba9beba60eeabd5a6dd114480cfb52a1d53d4f2f9c89d5048324dc6f6',condition:'awake',dispatch:'timed',innerChance:30,helper:'flying'},
 firefang:{sha256:'7e27cf4b227ee93f0fabbbd91ca61ea7047d0e5fe766e44f7c6ee592e56d44fd',condition:'awake',dispatch:'timed',innerChance:45,helper:'fire'},
 thunderpunch:{sha256:'a955325a61797355b6247e008fdf1aa22c4a2b6df1ff8b6bfce52de76971f705',condition:'awake',dispatch:'timed',innerChance:45,helper:'electric'},
 thunderfang:{sha256:'02da1308596365b34c6371adeb8458d442326b1016e03b48c147c336abb87a40',condition:'awake',dispatch:'timed',innerChance:45,helper:'electric'},
 volttackle:{sha256:'ce67c60b99ba8a290a579a4ed1e6dc216b92a1ae0c09004ea938315a1a77d684',condition:'awake',dispatch:'timed',innerChance:42,helper:'electric'},
 focuspunch:{sha256:'307537d80d7da7ed7e5b3126dc1e7163ad937eed1deeae6d97a15795e9309608',condition:'awake',dispatch:'timed',innerChance:40,helper:'fighting'},
 firepunch:{sha256:'67fbbcb74c4e064e189814ceeb9dcbcde4a112b24bf9ec6c0ace1ccb3859e64f',condition:'awake',dispatch:'timed',innerChance:40,helper:'fire'},
 crunch:{sha256:'f59be6cb6cc0edbdc21a8bf3ab6a0a02cc42fe9dd4383dea9d9f844b1e7d3702',condition:'awake',dispatch:'timed',innerChance:40,helper:'dark'},
 superfang:{sha256:'3925b33832c243c2a5fd2e3abaf97af4f50f9ee7903e5f86dfac268109fc267c',condition:'awake',dispatch:'timed',innerChance:30,helper:'normal'},
 aircutter:{sha256:'db55a05cc72f05adc56f985f904aae596570417e6cb2c8d6a7fbb28469dc2f72',condition:'awake',dispatch:'timed',innerChance:35,helper:'flying'},
 stickmerang:{sha256:'8684829ff7e1a14fb641eae9c03ca457836bc6a34284728ff2cf399a64726960',condition:'awake',dispatch:'timed',innerChance:40,helper:'flying'},
 shadowpunch:{sha256:'ea7c7d680d1ed27cbf1a8971bd1b49698ca1584fbab119dd4b9c649840346949',condition:'awake',dispatch:'timed',innerChance:40,helper:'ghost'},
 bodyslam:{sha256:'0a9397d681977c297319c5372cc4fe1640685ebe35b981a87cb76f7aeb424c94',condition:'awake',dispatch:'timed',innerChance:40,helper:'normal'},
 furyattack:{sha256:'ab1ef2c40f855f5e713dd5cea7a6ebd1ecc39d5578b1964ea6ffc544ec0698c5',condition:'awake',dispatch:'timed',innerChance:45,helper:'normal'},
 greatlove:{sha256:'c97b7ed090d8c183acc5250aab511fb93726444682aa35634786cede0fc72b71',condition:'awake',dispatch:'timed',innerChance:35,helper:'normal'},
 spikecannon:{sha256:'a382dd99dac545594b40428e72f7a620c98203e169305a285c1d9100d0f43c07',condition:'awake',dispatch:'timed',innerChance:30,helper:'normal'},
 takedown:{sha256:'533519bd2b8aa9c3e37543c9f43f0590e6d016777f9d9e6e1673bd4ad569c63f',condition:'awake',dispatch:'timed',innerChance:40,helper:'normal'},
 triattack:{sha256:'892f91bf1cb5a8e67a3a0c0af1b42cc61bb435aa762611f3b91e4098385b39a5',condition:'awake',dispatch:'timed',innerChance:40,helper:'normal'},
 sludgewave:{sha256:'511911d913ccafe35047a88170ce0a478779d53bf7936aaf71ed10e017317568',condition:'awake',dispatch:'timed',innerChance:35,helper:'poison'},
 toxic:{sha256:'f716948a27c1b7bcf5eb793b61c4826607ef8f4f4d94c322d6ec2a252cfd7f48',condition:'awake',dispatch:'timed',innerChance:40,helper:'poison'},
 psyshock:{sha256:'55d9d09afb010298f86dc30adb0fe6808bf7fd3178c46bb6291addbe7b4af7e5',condition:'awake',dispatch:'timed',innerChance:40,helper:'psychic'},
 xscissor:{sha256:'c0efe3a27edec82c56714bedba86347585477044b9425ec21d2f1962239131c2',condition:'awake',dispatch:'timed',innerChance:35,helper:'bug'},
 strafe:{sha256:'314fd6c67a712c972466ee8311c5437dee35a45bed3a7d3dc618c4d26867c645',condition:'awake',dispatch:'buff',innerChance:25,helper:'normal'},
 darkaccurate:{sha256:'b192c9bf211d364ee34d403b3427d96c4585709b9587edd315be01e13371ecbf',condition:'awake',dispatch:'buff',innerChance:35,helper:'ghost'},
 miracleeye:{sha256:'df93d83a9bbf3a2e0ae54e43584a3b9639ec204fe50d64da19d982e717c21c21',condition:'awake',dispatch:'buff',innerChance:35,helper:'psychic'},
 healarea:{sha256:'89e775ada6ed0fbf0d920c28e9461765a6bdf713036448d8a8b76e76837374ec',condition:'injured',dispatch:'heal',innerChance:25,helper:'normal'},
 meanlook:{sha256:'29b2956e778655d14d5b4c99b84e8048c727304f39fb73ab711862f5aa23ad5d',condition:'awake',dispatch:'status',innerChance:30,helper:'normal'},
 gigadrain:{sha256:'d944ecddc94c6d0a0796b5dc81308495aa7ad13a0013b20728407e6be5887948',condition:'awake',dispatch:'direct',innerChance:40,helper:'grass'},
 sludgebomb:{sha256:'a0d11e84cb57ac90c0560eea948b9c52e606cc076fc0266128fc73b12f43286e',condition:'awake',dispatch:'direct',innerChance:35,helper:'poison'},
 stomp:{sha256:'9b567431ef44c545dda8496b0c40ba6508ddfb75afe04e22ce19b23c4cd16301',condition:'awake',dispatch:'direct',innerChance:35,helper:'ground'},
 hypervoice:{sha256:'626ad5dde6295a701f020f6b0199a84dce3a3d78a2a522490bb8ae528f3982ef',condition:'awake',dispatch:'direct',innerChance:40,helper:'normal'},
 // Eighth batch: highest-coverage original gates, exact existing active plans.
 stunspore:{sha256:'ad3aabfbd4791874cb65216184c1fae84cd79f1a2f2c98ef13b7ad943cce16b1',condition:'awake',dispatch:'status',innerChance:25,helper:'grass'},
 aquatail:{sha256:'8f8309fa387bc8cdc3f4ec6facf4dfd7c0baa1d903d91f490a66a292dc88153d',condition:'awake',dispatch:'direct',innerChance:45,helper:'water'},
 stoneedge:{sha256:'d79c00184dbec2db5cd70839bb9a0dce3d7adabae08cefb9599b3c6dd749744b',condition:'awake',dispatch:'direct',innerChance:50,helper:'rock'},
 psychic:{sha256:'e0ab078456982afe1b956b7a96cad112df8ed51ca918d8111bca92cd61ebf6ff',condition:'awake',dispatch:'direct',innerChance:35,helper:'psychic'},
 drillpeck:{sha256:'66382aef22830a4c8129f0c4029c4cc80904b4efcf0eadc1e3cdf1edcf0fbe65',condition:'awake',dispatch:'direct',innerChance:40,helper:'flying'},
 flamewheel:{sha256:'d7d6eb98197655886d43739c758b38666c710aef25236127fa1afd041c39ac21',condition:'awake',dispatch:'timed',innerChance:45,helper:'fire'},
 poisonfang:{sha256:'2a85e9bc4b7f6df7cb4e2fa328d62a565866e651e4d78ed0509ac053dd8b0ba3',condition:'awake',dispatch:'direct',innerChance:45,helper:'poison'},
 horndrill:{sha256:'4ac606bfd1a286a7393f1dbf3cddbd3ee22d92ad5893846f88a40f255804afae',condition:'awake',dispatch:'direct',innerChance:35,helper:'normal'},
 megakick:{sha256:'2f688573749812f5fb297e0ccdc887d88a3d1f3cb9f4c4db7d16c0f6c934b4b3',condition:'awake',dispatch:'direct',innerChance:40,helper:'fighting'},
 megapunch:{sha256:'ca7cd507cbb7314a411ae929c5078c19c9c267a192bb0f170ed2a65e7973ca4e',condition:'awake',dispatch:'direct',innerChance:40,helper:'fighting'},
 slash:{sha256:'4681cd5be108d59bfb20423094aa0c910f277bd26e093e1979ab0ff148501b92',condition:'awake',dispatch:'direct',innerChance:50,helper:'normal'},
 muddywater:{sha256:'f3c28b9c91d9e8c31dd83561b0ef8132c7bcbdb782c214c536b2d5df13cc79aa',condition:'awake',dispatch:'timed',innerChance:45,helper:'water'},
 bugbite:{sha256:'13b60951982decacb610cccba489a2fe088dad26c9ac14a20a7170e14d42f886',condition:'awake',dispatch:'direct',innerChance:50,helper:'bug'},
 dragonbreath:{sha256:'dec6a31f78584ad88098c368d5403b870783ee3f05044fbc09858240798860ba',condition:'awake',dispatch:'direct',innerChance:40,helper:'dragon'},
 dynamicpunch:{sha256:'89e6be9c5596179da91e9e06a6efae25ec2ff6d459c3d5ab64c1c38f77302d79',condition:'awake',dispatch:'direct',innerChance:40,helper:'fighting'},
 guillotine:{sha256:'ef2ae3d4e4a277ea732a9417f8d90cf115eb4f00512444403374aeba0c768947',condition:'awake',dispatch:'direct',innerChance:50,helper:'normal'},
 gunkshot:{sha256:'f3a5c3cb8d023cd82915683b1bf28c721052f2167c1cc16ea911de0f38a5a5a9',condition:'awake',dispatch:'direct',innerChance:50,helper:'poison'},
 nightshade:{sha256:'c9c15cb7a2590c30236a19e690c9d2ac0253b0287a552a4ea802a643df8b1c09',condition:'awake',dispatch:'direct',innerChance:35,helper:'ghost'},
 slam:{sha256:'147d9f615f93529968875bc38dd2930deebc77c18e45f87a7e3b9999ea29e8bb',condition:'awake',dispatch:'direct',innerChance:40,helper:'normal'},
 thunder:{sha256:'2ebe10c02c66277f1e1c91dc5921dd5fbe7ac865270d0a7546ba733f3b69a286',condition:'awake',dispatch:'direct',innerChance:40,helper:'electric'},
 bubbles:{sha256:'91a650ac8adf203d767a57552fd08ac42ee6bec600ac0502d341a62d02388a65',condition:'awake',dispatch:'direct',innerChance:50,helper:'water'},
 crosschop:{sha256:'2479f7e3b7892e3e3038b8cbaa99d6615e88752e32a577c8faf412712d70a162',condition:'awake',dispatch:'direct',innerChance:40,helper:'fighting'},
 dragonclaw:{sha256:'ddff9ba484c8c2d4053f409de96f4b225fd38d432cf73d7190f40fdf1a5bd278',condition:'awake',dispatch:'direct',innerChance:50,helper:'dragon'},
 headbutt:{sha256:'dee07f92bcc8fdc1bf74b55887a971be1818f59f0f0679d4c9067bca88a21491',condition:'awake',dispatch:'direct',innerChance:50,helper:'normal'},
 hornattack:{sha256:'e6b0f80c48ae0bc2cd0275418fcf58c5a7b5840e1b08067c22c12bd4ee1d43cb',condition:'awake',dispatch:'direct',innerChance:45,helper:'normal'},
 hydropump:{sha256:'0df0eb66dd084bb13a914ff0c11a7ea33b0ec510ad1c714e235c29500d3ca4ca',condition:'awake',dispatch:'timed',innerChance:40,helper:'water'},
 icywind:{sha256:'23a7921befc0f7d00ca6f80a9ce80482f2aad7603cc853b674f8cd8d79da6050',condition:'awake',dispatch:'direct',innerChance:35,helper:'ice'},
 powergem:{sha256:'874998a065216398d942e5a7de9ae42b0bd391946e276aee6140c1ef9b328e2c',condition:'awake',dispatch:'timed',innerChance:35,helper:'flying'},
 psywave:{sha256:'b6cf7445da8e41437971fc081cdcc7aee320edf6df2d8e7a83c1bf8146a19b93',condition:'awake',dispatch:'direct',innerChance:40,helper:'psychic'},
 superpower:{sha256:'6b8eea8b60acdf7b8588c864af9ac9b9d5ac19f9dbcbf3af52bcdecd5c209195',condition:'awake',dispatch:'direct',innerChance:40,helper:'fighting'},
 toxicspikes:{sha256:'48a18fd62325e0296e7fccfdc78c46507c9b2e8e3b3aa02e9baef1b3c841542b',condition:'awake',dispatch:'direct',innerChance:40,helper:'poison'},
 bite:{sha256:'0aaaa8b93a7c1cc1764efb403b9c6bf45b4804e989a3887bbbbe2d51380ff5a7',condition:'awake',dispatch:'direct',innerChance:50,helper:'dark'},
 // Ninth batch: shared heal, damage/status and wake-hit dispatch.
 softboiled:{sha256:'a79871a2e4406c3c020537d16d494bceb9a82b9033d6ee67eb36f228f32bf4f6',condition:'injured',dispatch:'heal',innerChance:40,helper:'normal'},
 confusion:{sha256:'c0d68dc0aae99b3bd6078affef8a6a6ec476cc68b4d43be2e594dbceeb869418',condition:'awake',dispatch:'direct',innerChance:35,helper:'psychic'},
 wakeupslap:{sha256:'f41261e75810a3a570a1286526b9f8e075d0e73898d0c0a6a3ec2e40981a77d7',condition:'awake',dispatch:'direct',innerChance:45,helper:'fighting',wakeSleep:true},
 // Tenth batch: original self-buff gates, shared existing bounded buff handlers.
 agility:{sha256:'d64c1b3fabee6f29b531c25282cc1533d4c07071241bb699931fcd60febd42d1',condition:'awake',dispatch:'buff',innerChance:40,helper:'flying',requiresUnprotected:true},
 wardog:{sha256:'9e8d9ab8918407b200c4fb1b94e1fb381b7f045ee911745f9aa25c6399e66705',condition:'awake',dispatch:'buff',innerChance:25,helper:'normal'},
 irondefenses:{sha256:'8dc130dffeb8d55ad3ae28ec9752392df66c5821a41a2f55bd5e54c178944b27',condition:'awake',dispatch:'buff',innerChance:45,helper:'normal'},
 magiccoat:{sha256:'84343dd006d8d68850a8edd7a180e21f57a2afb3c36709cb48adff5de3deac22',condition:'awake',dispatch:'buff',innerChance:40,helper:'psychic'},
 // The XML spell registry calls this move Hide, while the learned move is Invisible.
 invisible:{sha256:'d9730ec0b21d29d5c75dfd8cb4cd1e62087fb913471e30744f3a95f35746c8ad',condition:'awake',dispatch:'buff',innerChance:35,helper:'ghost',registeredAlias:'hide'},
 // Fighting buffs: original typed gate; their temporary chance bonus applies only to the none gate.
 furiouslegs:{sha256:'0ba5aecfac869a318944d026e58602811f61f2dca2cc7117403637e5d8f99fab',condition:'awake',dispatch:'buff',innerChance:25,helper:'fighting',passiveChanceBuff:true},
 ultimatechampion:{sha256:'f2450008869f28e64302538707e893754cb3c1a2d2ce83a8dc4848f56eba6a80',condition:'awake',dispatch:'buff',innerChance:25,helper:'fighting',passiveChanceBuff:true},
 // Source-registered learned Ice Punch reuses its existing hit + delayed art + freeze adapter.
 icepunch:{sha256:'fe38d8bcf59d79f9c70844d68cc627905f69219844aa8a975c1d9a67a87e87c5',condition:'awake',dispatch:'timed',innerChance:40,helper:'ice'},
 // Learned passives whose existing owned dispatchers can be reused without
 // introducing a separate damage budget, spell slot or new probability.
 acidarmor:{sha256:'5857898999dcd054a2cca72cf3041eb788bd44604451ca2da250f96b6ee56148',condition:'awake',dispatch:'buff',innerChance:40,helper:'poison'},
 triflames:{sha256:'5fe381eff9dcd6c61f5e1a528e2cf68c6205d6f9015807c6310f78b13aba801c',condition:'awake',dispatch:'direct',innerChance:35,helper:'fire'},
 leafblade:{sha256:'2170fe67e756a7f9675d36586131e57207c6b3fa24c9810c71d563d561ee3e42',condition:'awake',dispatch:'direct',innerChance:40,helper:'grass'},
 // Registered attacks: reuse the reviewed learned damage/heal and timed plans.
 absorb:{sha256:'72f24dc247823999e03ec5ff81eeb59b341c6ae90ecced1e3f5d7937da7c8ddd',condition:'awake',dispatch:'direct',innerChance:40,helper:'grass'},
 electricstorm:{sha256:'5df8a9c6abbf399482b6c56e0a3479fb6d2cff1c510f060517ad456c2538ff87',condition:'awake',dispatch:'timed',innerChance:25,helper:'electric'},
 megahorn:{sha256:'5d9b9552f8ed93c5acb051742e6eafeac11adc235d0eb8b4176e0032adb0263b',condition:'awake',dispatch:'timed',innerChance:40,helper:'bug'},
 // Native spell variants: preserve the different learned-active plans.
 hyperbeam:{sha256:'9ddcb56e500464cd0e39b03625d6e07e47e02d5c1c0f57fd48f2e3cfdf1fd2d5',condition:'awake',dispatch:'direct',innerChance:40,helper:'ice',variant:'nativeBeam'},
 frostbreath:{sha256:'0b05f1f66824a6ab72c570c50f6108c0dbe9f17b8a6f82a15b367f1fabed9ab9',condition:'awake',dispatch:'direct',innerChance:40,helper:'ice',variant:'nativeFrost'},
 // Exact Mortal Gas monster spell: 35% poison gate and the same radial
 // shoot/helper plan as the installed learned move. XML chance/interval
 // still come from each species' archived attack row.
 mortalgas:{sha256:'cb62c731b943b918ded6cc4d28e29c3cd8096a9b021d649f25c367bc5d482575',condition:'awake',dispatch:'timed',innerChance:35,helper:'poison'},
 rocknroll:{sha256:'e22d0d6ede159f9a26aa962b5e1a78ed779bab6811e730f6e84913c6fe924ae9',condition:'awake',dispatch:'timed',innerChance:30,helper:'normal',variant:'nativeRockRoll'},
 charm:{sha256:'8523b682d681294f36f09a18fc61657d5893723713726a145c8783c7cc1d2bbe',condition:'awake',dispatch:'special',innerChance:40,helper:'normal',special:'charm'},
 // Actual source-registered special learned passives only.
 mimicwall:{sha256:'bb9313606d5a29be098ba361ba1f3982c3961f459f0457f285f3f37f26586ba9',condition:'awake',dispatch:'special',innerChance:40,helper:'psychic',special:'wall',variant:'nativeMimicWall'},
 shredderteam:{sha256:'a26bc1a980446193f2496dc8535d309fca70b1eaf346eae62e47b643697a68a7',condition:'awake',dispatch:'special',innerChance:40,helper:'normal',special:'clones',variant:'nativeShredder'},
 substitute:{sha256:'f180a6013bd2cd8b0fa06bf5a63a51511d007011e6cf1672a45d14d747d90341',condition:'awake',dispatch:'buff',innerChance:20,helper:'normal',variant:'nativeSubstitute'}
});
// These six source-only spell registrations are evidence, NOT permission to add
// a new owned learnset row, a hidden bonus, or an invented cooldown.
const nativeSpecial=Object.freeze({
 demonkicker:{sha256:'a50d171e7b233ebfedb62e6f2fe8c20e1e9a9725a84876dcc937788320e5ab29',innerChance:80},
 demonpuncher:{sha256:'71baaec9421994feb4f7d808f86184b7b4cabcd20a0cf4e20a29808f26ec2e58',innerChance:70},
 evasion:{sha256:'cd091218a2255ea08051c5a7ad15bb3a2105a956e0918e70952f49f557d16e3a',innerChance:80},
 foresight:{sha256:'c246372e2c460a4c0736efc52ca74d505b24e7883850059d43643bc1c9e42fac',innerChance:90},
 bonechop:{sha256:'80a500c84ec31f05826ccf3a8463596ae37d9a16d8899bddd524f35b6d219de9',innerChance:70},
 doubleteam:{sha256:'36538d8d520dea0d6bd69446b47341265925b2e77893f939f003f7b569e83f72',innerChance:40}
});
function helperEvidence(root){
 const dir=path.join(root,'assets/original-library'),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8')).sources,enc=fs.readFileSync(path.join(dir,m.file));assert.equal(sha(enc),m.sha256);
 const raw=z.gunzipSync(Buffer.from(enc.toString('ascii'),'base64'));assert.equal(sha(raw),m.decodedSha256);
 const files=JSON.parse(raw).files,entry=files['data/lib/vocation.lua'],bytes=Buffer.from(entry.rawBase64,'base64'),body=bytes.toString('latin1');
 const effects=files['data/lib/move effect.lua'],effectBytes=Buffer.from(effects.rawBase64,'base64');assert.equal(sha(effectBytes),effects.sha256);assert(/local protect\s*=\s*10010\b/.test(effectBytes.toString('latin1')),'Agility source protect storage');
 assert.equal(sha(bytes),'563a8897f6f37fa81bdeed982dc9e6f6dfb6b7eade2685c6fbcc14c279c4d792');
 assert(/if getPokeMoves\(getPokeName\(cid, 1\)\) then\s+per = 0/.test(body)&&/else\s+per = 1/.test(body),'original companion learned-move gate');
 assert(/if elemental == 'none' then\s*if isChancePassive\(cid\) then\s*return 1\.5\s*else\s*return 1/.test(body),'original none-only chance multiplier');
 assert(/function doAddChancePassive\(cid, time\)\s*exhaustion\.set\(cid, passive, time\)/.test(effectBytes.toString('latin1')),'original temporary passive chance storage');
 return {source:'data/lib/vocation.lua',sha256:entry.sha256,originalLearnedMoveMultiplier:0,offlineDesignatedPassiveMultiplier:1,boostedHelper:'none',boostedMultiplier:1.5};
}
function attrs(text){return Object.fromEntries([...String(text).matchAll(/([a-zA-Z][\w]*)\s*=\s*(["'])(.*?)\2/g)].map(m=>[m[1].toLowerCase(),m[3]]));}
function attackRows(content,species){
 const def=content.monsterDefinitions?.[species];if(!def)return [];
 const path='monster/'+def.source.replace(/^monster\//i,''),raw=Object.entries(content.monsterArchive||{}).find(([p])=>p.toLowerCase()===path.toLowerCase())?.[1];
 if(!raw)return [];
 const block=raw.match(/<attacks\b[^>]*>([\s\S]*?)<\/attacks>/i)?.[1]||'';
 return [...block.matchAll(/<attack\b([^>]*?)(?:\/?>)/gi)].map(m=>({...attrs(m[1]),source:path}));
}
function pack(root,content,species){
 const files=loadSpells(root),scriptCandidates={};
 for(const [source,row] of Object.entries(files)){
  if(!/\.lua$/i.test(source))continue;
  const raw=Buffer.from(row.rawBase64,'base64');assert.equal(sha(raw),row.sha256,source);
  const body=raw.toString('latin1'),name=norm(source.split('/').at(-1).replace(/\.lua$/i,''));
  const helper=body.match(/math\.random\(\s*1\s*,\s*100\s*\)\s*<=\s*(\d+)\s*\*\s*getChanceCast\(\s*cid\s*,\s*['"]([^'"]+)['"]\s*\)/i);
  const simple=body.match(/math\.random\(\s*1\s*,\s*100\s*\)\s*<=\s*(\d+)/i);
  if(helper||simple){const info={source,sha256:row.sha256,innerChance:Number((helper||simple)[1]),helper:helper?.[2]||null,conditionLine:body.split(/\r?\n/).find(s=>s.includes((helper||simple)[0]))?.trim()||''};(scriptCandidates[name]||(scriptCandidates[name]=[])).push(info);}
 }
 const verified={};
 for(const [name,rule] of Object.entries(reviewed)){
  const script=scriptCandidates[name]?.find(s=>s.sha256===rule.sha256);
  assert(script&&script.innerChance===rule.innerChance&&(script.helper||null)===(rule.helper||null),'Reviewed Lua gate mismatch '+name);
  if(rule.condition==='sleep')assert(/isSleep\(cid\)/.test(script.conditionLine)&&/isFreeze\(cid\) or isSilence\(cid\)/.test(script.conditionLine));
  if(rule.requiresUnprotected){const body=Buffer.from(files[script.source].rawBase64,'base64').toString('latin1');assert(/getPlayerStorageValue\(cid, 10022\) and getPlayerStorageValue\(cid, 10010\) <= 0/.test(body)&&/doIncreasesDEF\(cid, 10, 1, 25\)/.test(body),'Agility protect gate and defense callback');}
  if(rule.passiveChanceBuff){const body=Buffer.from(files[script.source].rawBase64,'base64').toString('latin1');assert(/doAddChancePassive\(cid, 7\)/.test(body)&& (name==='furiouslegs'?/doIncreasesATK\(cid, 7, 1\.5, 24\)/:/doIncreasesDEF\(cid, 7, 1\.5, 23\)/).test(body),'original fighting buff '+name);}
  if(name==='mortalgas'){
   const body=Buffer.from(files[script.source].rawBase64,'base64').toString('latin1');
   const matrix=body.match(/local area_4x4\s*=\s*\{([\s\S]*?)\r?\n\}/)?.[1],rows=[...(matrix||'').matchAll(/\{([^}]+)\}/g)].map(m=>m[1].split(',').map(x=>Number(x.trim())));
   assert.deepEqual(rows,[[0,0,1,1,1,1,1,0,0],[0,1,1,1,1,1,1,1,0],[1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1],[1,1,1,1,2,1,1,1,1],[1,1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1,1],[0,1,1,1,1,1,1,1,0],[0,0,1,1,1,1,1,0,0]],'Mortal Gas literal original radial mask');
   assert(/doDamageElementShootArea\(cid, getThingPos\(cid\), area_4x4, 'poison', 11, 161, 143, 7, 15\)/.test(body)&&/doSlowArea\(cid, getThingPos\(cid\), area_4x4, 'ground', 10\)/.test(body)&&/doPoisonArea\(cid, getThingPos\(cid\), area_4x4, 15, 0\.5\)/.test(body),'Mortal Gas exact source dispatch and helper parameters');
  }
  verified[name]={...rule,script:script.source};
 }
 const registry=JSON.parse(fs.readFileSync(path.join(root,'assets/source-spells/manifest.json'),'utf8')).registered;
 const aliases={};
 for(const [name,rule] of Object.entries(verified))if(rule.registeredAlias){
  assert(registry.some(r=>norm(r.name)===rule.registeredAlias&&r.present===true&&r.path===rule.script),'Original spell registry alias '+name);
  const body=Buffer.from(files[rule.script].rawBase64,'base64').toString('latin1');
  assert(/CONDITION_PARAM_TICKS,\s*2900\)/.test(body)&&/doSendMagicEffect\(getThingPos\(cid\),\s*128\)/.test(body)&&/doSetCreatureOutfit\(cid,\s*\{lookType = 383\},\s*3000\)/.test(body),'Original Invisible duration, art and outfit');
  aliases[rule.registeredAlias]=name;
 }
 const result={schema:1,rules:{},audit:{scriptCandidates,registered:[],reviewed:Object.keys(verified),helper:helperEvidence(root),aliases}};
 for(const s of species){
  const attacks=attackRows(content,s.key);
  for(const row of attacks){
   const registeredName=norm(row.name),name=aliases[registeredName]||registeredName,script=scriptCandidates[name];
   if(!script?.length)continue;
   const chance=row.chance===undefined?100:Number(row.chance),interval=Number(row.speed??row.interval??2000);
   if(!Number.isFinite(chance)||chance<0||chance>100||!Number.isFinite(interval)||interval<=0)continue;
   result.audit.registered.push({species:s.key,move:row.name,canonicalMove:name,source:row.source,chance,interval,script});
   const rule=verified[name];
   if(rule&&chance>0)(result.rules[s.key]||(result.rules[s.key]={}))[name]={...rule,chance,interval,source:row.source};
  }
 }
 // Owner-approved BBTK balance, not an archived XML registration.
 // The original source inventory remains unchanged; use the already reviewed visual.
 const jynx=species.find(s=>s.key==='jynx');
 assert(jynx&&(jynx.moves||[]).some(m=>norm(m.move)==='frostbreath'),'Jynx learned Frost Breath missing');
 assert(!result.rules.jynx?.frostbreath,'Do not overwrite a real registration');
 const ownerFrost={...verified.frostbreath,variant:'jynxFrost',chance:15,innerChance:100,interval:2000,cooldown:12,ownerBalance:true};
 (result.rules.jynx||(result.rules.jynx={})).frostbreath=ownerFrost;
 result.audit.ownerAdaptations=[{species:'jynx',move:'frostbreath',chance:15,interval:2000,cooldown:12,element:'ice',freezeChance:.2,freezeSeconds:7}];
 // Keep this inventory audit-only; no native-only spell enters browserData.rules.
 const learnsets=new Map(species.map(s=>[s.key,new Set((s.moves||[]).map(m=>norm(m.move)))]));
 result.audit.nativeSpecial=Object.entries(nativeSpecial).map(([name,expected])=>{
  const script=scriptCandidates[name]?.find(s=>s.sha256===expected.sha256);
  assert(script&&script.helper==='none'&&script.innerChance===expected.innerChance,'Native special source gate '+name);
  assert(registry.some(r=>norm(r.name)===name&&r.present===true&&r.path===script.source),'Native special registry '+name);
  const rows=result.audit.registered.filter(r=>r.canonicalMove===name&&r.chance>0).map(r=>({species:r.species,source:r.source,chance:r.chance,interval:r.interval,learned:learnsets.get(r.species)?.has(name)===true}));
  return {name,source:script.source,sha256:script.sha256,innerChance:script.innerChance,helper:script.helper,rows};
 });
 assert(result.rules.snorlax?.sleeptalk,'Registered Snorlax Sleep Talk XML row missing');
 assert(result.rules.dragonite?.skystorm,'Registered Dragonite Sky Storm XML row missing');
 return result;
}
module.exports={pack,attackRows,reviewed};
