# Cân bằng chơi đơn — 0.1.0

## Update0.1.33

See [SOURCE-PARITY-033.md](SOURCE-PARITY-033.md) for the current265-rule/89-projectile binding inventory, native poses/walls, bounded helpers and explicit source/offline differences. Older pending counts below are historical. Six active/four passive and original assets remain; binding coverage is not whole-game parity or physical-phone certification.

Mỗi Pokémon tối đa sáu active + bốn passive, tổng mười. Learnset dư chỉ để tham chiếu. Active giữ original move index để cooldown save cũ không mất. Ditto dùng Transform rồi nhận đúng profile dạng mới, không cộng hai bộ passive. Tyrogue phục dựng dùng tối đa sáu chiêu cơ bản võ sĩ.

Cooldown sau chuyển: damage 5–26s, control 12–26s, support 15–28s; khóa chung giữa hai cast 450ms, đổi Pokémon khóa1s. Đủ cấp mới dùng được. Ngân sách passive: charge +3% mỗi chiêu, ward5%, pressure làm chậm có hồi nội bộ8s; trần12%/15%/15%. Không có passive tự tung thêm chiêu.

Sát thương dùng ATK/DEF hoặc SP.ATK/SP.DEF, hệ số theo hệ và STAB1.15; hiệu quả hệ kép cap3x, miễn nhiễm bằng0. HP/DEF/SP.DEF loài giảm sát thương nhận. Skill damage cap72, secondary AoE65%, tối đa8 mục tiêu. Đòn thường loại Normal tuân miễn nhiễm, đặc biệt không gây damage lên Ghost. Boost tối đa50, mỗi điểm tăng0.4% sát thương và0.2% chống chịu.

Sleep/freeze/paralysis khống chế3s và có cửa sổ miễn nhiễm5s; poison/burn tick theo giây6s. Seed gây damage và hồi cho Pokémon đang ra sân. Exposed giảm giáp; weaken/blind/confusion giảm damage25%; root giữ chân, silence chặn cast. Drain hồi35% damage; recoil15% giữ ít nhất1HP, self-destruction làm xỉu. Heal20%, buff8s; attack20%, guard20%, reflect20% với cap8damage, weather tăng20% đúng hệ. Guard/passive cộng trần30%. Splash không được tặng buff. Không mô phỏng tất cả cơ chế môi trường hay summon đặc biệt của Lua cũ.

Quái hoang dùng level từ source spawn range, có phân nhóm hiền/thù địch; dùng chiêu đã mở với nhịp6–7s, basic giữ nhịp chậm. KO cho EXP theo level, Pokémon dự bị còn khỏe nhận20%, cap100. Người chơi hết HP trở lại nơi hồi phục, mất tối đa200xu; Pokémon xỉu cần đổi con/Revive/hồi phục. Gym cấm bắt, potion/medicine/revive và auto. Tránh nguồn farm reward trùng; Coliseum thưởng mỗi đợt một lần và lưu đối thủ còn sống.

Giữ45s Pokémon xỉu để bắt, một lần ném, sau60s respawn. Bảy ball dùng hiệu ứng gốc; Master Ball bảo đảm thành công trên mục tiêu hợp lệ, loại khác có trần95%. Bắt sống, bắt gym, ngoài tầm/tường chắn không tốn bóng. Đội đầy gửi PC.

## Báo cáo mô phỏng

`node tests/balance.cjs` chạy151 loài cấp30 trước Rattata cấp30, tick250ms/cast/AI thật, RNG cố định, không dùng item. 150 loài thường thắng trong một phút; Ditto cần chủ động biến hình và không được tính vào150. Đây là kiểm tra quái thường, không đại diện mọi boss hoặc PvP. Báo cáo máy đọc được có median/thời gian chậm nhất từng loài tại `docs/generated/balance-trials.json`. Bộ kiểm tra còn kiểm chứng bulk, status, type immunity; browser suite xác nhận cast/KO/catch thật.

Các hằng số nằm ở `src/balance.js`; thuật toán chọn chiêu ở `src/combat.js`, tier/spawn ở `src/content.js`, AI/đấu trường ở `src/encounters.js`. Khi đổi công thức phải chạy lại cả logic + browser, giữ save v1 và ngân sách6/4.

### 0.1.9 — delayed impacts
Gust giữ lịch nguồn 7 ô mỗi200ms, FX171 ở ô lẻ; dùng công thức cân bằng hiện có tại thời điểm ô trúng đòn. Đối thủ né được nếu ra khỏi ô; một hit/đối thủ/luồng, tối đa8. Giữ range kích hoạt cũ, LOS/khu an toàn, cùng nhóm encounter; không đánh lan shiny chưa chọn, auto dừng hủy timeline. Queue64 runtime-only, không đổi save hoặc hồi chiêu.

### 0.1.12 — chuỗi hit đơn mục tiêu
Doubleslap, Triple Kick/Punch, Fury Swipes chia một ngân sách sát thương đã cân bằng (trước bonus passive/làm tròn từng hit) thành các phần theo trọng số Lua; Meteor Mash/Super Fang dời damage đến 100/300ms. 9 chiêu còn lại có hit đầu và magic sau, magic không gây thêm damage. Một lần hồi chiêu, một lần thử status; giữ recoil của Volt Tackle. Hit trễ kiểm tra mục tiêu gốc còn sống, trong tầm và LOS, không tự chuyển mục tiêu. Không thay đổi active/passive/save. Helper gốc chưa mô phỏng đủ.

### 0.1.13 — các vùng đánh theo thời gian
18 quy tắc luồng thẳng/dải ba ô/vòng/tia tỏa sử dụng lịch và vị trí cố định từ Lua gốc. Mỗi mục tiêu được tính tối đa một hit trong cả chuỗi (tối đa8 mục tiêu) theo cân bằng Gust; flash không gây thêm damage. Giữ vị trí sống, LOS, safe/encounter/shiny/farm/auto, cooldown và save hiện tại. Không thay đổi trạng thái chính xác theo Lua helper ở đợt này.

### 0.1.14 — vùng đánh di động và nhánh loài
Các phase theo vị trí caster hiện tại; Whirlwind/Squishy giữ hướng lúc cast, Fury Cutter/Red Fury đọc hướng mới. Chuỗi lặp chia ngân sách per-target theo trọng số phase, Synchronoise luân phiên hai hệ; status thử một lần/đối thủ hợp lệ, tối đa8 đối thủ riêng biệt. Earthquake/Poison Gas 17–19 đợt, có thể bị khống chế làm dừng; Big Onix có ma trận lớn, Blastoise/Shiny Blastoise dùng Hydro Cannon 5-wide twin. Không tăng nguyên damage mỗi phase, không bù đợt hụt, giữ cooldown/save và giới hạn queue/FX. Helper source chưa port chính xác.

## Owner clarification — 2026-12-07

Existing generic passive bonuses are legacy, not intended final behavior. Reuse the original move's already-restored Lua-derived dispatcher and actual skill-specific conditions/intervals when available. No fabricated effects, no arbitrary blanket proc chance. Source trigger evidence is required for each passive; converted active skills without a source auto-cast rule need an explicit owner-approved trigger policy. Preserve six/four slots, shared original move index/cooldowns, Shiny/collateral and encounter guards, no recursive procs. Sleep Talk must check caster sleep. This is a migration requirement, not a completed runtime change.

### First source-backed owned passive — candidate

Sleep Talk now reads Snorlax's registered attack XML chance/interval (historical engine default2000ms if absent) and exact original spell hash af39b698... with inner50% while asleep. Frozen/silenced and existing offline fear/paralysis guards block. Original six branches use shared special dispatcher; auto branch4 has original power15 rather than active adapter11. Original move index/cooldown and save1 are reused; this one slot no longer grants a generic bonus. Other converted passive slots still use prior runtime while source conditions are audited, and the UI labels them not restored. XML wild attack polling is the explicit offline adaptation for owned auto-casts, not proof of original companion auto-cast scheduling. Build audit lists literal Lua probability candidates and registered XML rows, without executing raw Lua or inventing chances. No release until QA.

### Second source-backed passive batch

CI47740420892 verified first migration XML50%/2000ms × Lua50% while asleep. Archived vocation.lua (SHA256 563a8897...) returns per=0 for player-owned monsters with getPokeMoves. Owner's designated passive slots deliberately bypass only this suppression with companion multiplier1. Exact source spell hashes and rates: Sky Storm35%, Rage25%, Defense Curl30%, Harden30%, Calm Mind25%, Focus35%, Protect40%, Reflect50%, Recover35%, plus Sleep Talk50%. XML per species determines eligibility, chance and poll interval. Existing offline disabling-status guards, HP-missing requirement for healing, active skill duration/effects and bounded offline damage/healing adapters retained. Shared cooldown/index and support dispatcher; initial XML interval for new skills, one successful proc per tick. Tests log actual eligible slots, not just reviewed names. Unreviewed slots remain pending; no invented global proc rate.

### Third source-backed passive batch — candidate, CI pending

Reviewed exact archived Lua hashes and onCastSpell gates for furycutter 40%, pinmissile 40%, twister 30%, fireblast 35%, whirlwind 35%, petaldance 45%, solarbeam 35%, earthquake 30%, blizzard 35%, poisongas 30%, rockslide 40%, roar 35%, poisonpowder 30%. Timed/sequence and status-only passives reuse the same active timeline/status dispatcher, existing balanced damage/status adapters, XML species eligibility and original index/cooldown. A running companion timeline blocks new passive procs (otherwise startTimedMove replaces it); face the selected target before constructing live-direction phases. Existing six/four selection, Shiny guards and save schema unchanged. Audit now enumerates every actual passive slot and identifies missing registered triggers rather than counting script names as runtime support. Exact-head full logic and browser QA required; no release approval.


### Fifth source-backed passive batch — candidate

Exact archived Lua gate and existing active handler reviewed: discharge 35% (timed), focusblast 40% (timed), multipunch 30% (timed), triplekick 45% (timed), triplepunch 45% (timed), vitalthrow 35% (timed), drillrun 40% (timed), sandattack 30% (timed), smokescreen 50% (timed), doubleslap 50% (timed), furyswipes 50% (timed), venoshock 25% (timed), sing 35% (status), hypnosis 30% (status), supersonic 30% (status), lovelykiss 30% (status). Retain registered XML per-species chance and interval, existing local damage/status adapters, target/encounter/Shiny/cooldown safeguards. These are Lua inner chances, not final proc probabilities. Pending real-slot audit and full CI. Existing helper adaptations are not claimed to be complete source parity.


### Sixth source-backed passive batch — candidate

Shared active immediate-damage stage for explicit reviewed direct passive slots: thundershock 50% (electric gate), quickattack 45% (normal gate), tackle 45% (normal gate), irontail 45% (normal gate), metalclaw 50% (steel gate), crabhammer 45% (water gate), watergun 40% (water gate), vinewhip 45% (grass gate), supervines 45% (grass gate), eggbomb 50% (normal gate), waterball 45% (water gate), magnetbomb 35% (steel gate), bulletpunch 45% (steel gate), earthpower 40% (ground gate), electroball 35% (electric gate), fireball 45% (fire gate), flamethrower 45% (fire gate), icebeam 40% (ice gate), psybeam 40% (psychic gate), chargebeam 30% (electric gate), zapcannon 30% (electric gate), aurorabeam 40% (ice gate), round 40% (normal gate), dizzypunch 45% (normal gate), mudbomb 35% (ground gate). Preserve exact SHA and XML chance/interval, target validation, focus, facing, cooldown, existing original active effects and bounded offline damage. Not a claim of exact original wild-spell effect parity or full helper restoration. Real-slot damage/collateral regression and pending ranking added; exact-head CI required.


### Seventh source-backed passive batch — candidate

Source body hash and literal trigger review for wingattack 30% (timed), firefang 45% (timed), thunderpunch 45% (timed), thunderfang 45% (timed), volttackle 42% (timed), focuspunch 40% (timed), firepunch 40% (timed), crunch 40% (timed), superfang 30% (timed), aircutter 35% (timed), stickmerang 40% (timed), shadowpunch 40% (timed), bodyslam 40% (timed), furyattack 45% (timed), greatlove 35% (timed), spikecannon 30% (timed), takedown 40% (timed), triattack 40% (timed), sludgewave 35% (timed), toxic 40% (timed), psyshock 40% (timed), xscissor 35% (timed), strafe 25% (buff), darkaccurate 35% (buff), miracleeye 35% (buff), healarea 25% (heal), meanlook 30% (status), gigadrain 40% (direct), sludgebomb 35% (direct), stomp 35% (direct), hypervoice 40% (direct). Shared active handlers only, same real XML and Lua rolls, source skill conditions and existing local adaptations; injured guard for Healarea. Real-slot tests now also require actual bounded healing and buff outcomes without target damage, and full-HP healing refusal. No claims of full source parity until helper and effect discrepancies are resolved. Exact-head CI and actual coverage pending.


### Eighth source-backed passive batch — candidate

stunspore 25% (grass, status), aquatail 45% (water, direct), stoneedge 50% (rock, direct), psychic 35% (psychic, direct), drillpeck 40% (flying, direct), flamewheel 45% (fire, timed), poisonfang 45% (poison, direct), horndrill 35% (normal, direct), megakick 40% (fighting, direct), megapunch 40% (fighting, direct), slash 50% (normal, direct), muddywater 45% (water, timed), bugbite 50% (bug, direct), dragonbreath 40% (dragon, direct), dynamicpunch 40% (fighting, direct), guillotine 50% (normal, direct), gunkshot 50% (poison, direct), nightshade 35% (ghost, direct), slam 40% (normal, direct), thunder 40% (electric, direct), bubbles 50% (water, direct), crosschop 40% (fighting, direct), dragonclaw 50% (dragon, direct), headbutt 50% (normal, direct), hornattack 45% (normal, direct), hydropump 40% (water, timed), icywind 35% (ice, direct), powergem 35% (flying, timed), psywave 40% (psychic, direct), superpower 40% (fighting, direct), toxicspikes 40% (poison, direct), bite 50% (dark, direct). Source body SHA verification, actual registered XML and designated passive slot gates preserved. Stun Spore explicitly binds the reviewed `doSlowArea` 10-second stun slow to the existing shared handler rather than generic paralysis. No extra damage or added slots. No automatic Selfdestruction. Actual slot totals and browser QA pending.


Batch 8 correction: prior active integration test expected legacy paralysis. Updated resolved active test to require exact 10s slow, no paralysis or damage, and unchanged outside/untargeted Shiny guard. Preserve low-level parser compatibility; source binding and recipe are slow. CI rerun required.


### Ninth source-backed passive batch — candidate

Batch8 CI47756957104 and stacked Shiny research CI47757103265 both SUCCESS; 311/345 eligible slots. Review exact original spell bodies: Softboiled 40% normal, Confusion 35% psychic, Wake-Up Slap 45% fighting. Softboiled shares existing active healing (source 50%, existing offline bounded 35%, Focus x1.5 and injured guard); no new balance values. Confusion binds exact 7x7 source mask, FX135, 10s confusion instead of 3s. Wake-Up Slap shares active 8/16 power preparation and removes sleep on a sleeping target without inflicting sleep on an awake one. Target four registered passive slots, pending full CI. Other source mismatches remain deferred.

## Build 12: full learnset migration (2026-12-07)

Owner wants to retain the original Pokémon skill set, with six active controller buttons and no discarded excess skills. Stage 1 retains the exact six-active assignment and the original learnset index/cooldown identity, then appends every former reserve slot to the passive list, including all levels. `reserve` stays an empty compatibility field. Exact source-verified XML+Lua triggers can now dispatch on those additional slots using existing reviewed handlers. No trigger probability, damage multiplier, or generic stat buff is invented for a formerly reserved move. Pending rows are explicitly labeled in Pokémon info and the passive summary. The previous four legacy fallback effects remain bounded and unchanged during this structural stage to avoid an unrequested balance adjustment; they are not assigned to newly visible slots, and source-backed moves remain excluded from the fallback. The historical 315/345 covered slots are tested independently from the new complete census. The next stage inventories actual self-only buff skills versus area support and their existing source trigger eligibility; do not move an active buff to a nonfunctional passive until verified, and do not automate Selfdestruction. No player-controlled slot customization or new balance parameters in this commit. Ditto retains its special Transform behavior. No release, tag, public deployment, or main merge.

## Build 12: reviewed self-buff migration (after Shiny Kanto QA)

PR36 CI 47786661148 PASS: 151/151 Shiny, 298 decoded animation sheets, 49 external portraits, zero remote art requests. The preceding learnset baseline has 365 passive slots (326 eligible), 62 active self-buffs and 48 with reviewed XML/Lua buff triggers. This migration builds a per-species policy only after content and Shiny forms are installed, restricted to the nine reviewed names Rage, Harden, Defense Curl, Focus, Calm Mind, Strafe, Dark Accurate, Reflect, Protect with positive registered source polls, a reviewed self-only buff dispatcher and original rule. All 48 base slots should move to passive, including equivalent eligible Shiny and other forms. No new chances, power values or generic fallback stats. Keep prior active slots in relative order, fill removed slots with existing reviewed offensive handlers (prefer slots not already source-triggered), and keep the AOE tail / Rest last. If no eligible replacement exists leave fewer than six rather than invent a move. Sleep Talk, Dragonite Sky Storm, Rest and self-destruction are not promoted; pending seven self-buff names and area support stay as before until reviewed. The original source indices and recharge bank remain unchanged; prior passive effect records for unaffected slots stay unchanged, promoted slots no longer contribute their previous passive bonus. Source-free fixtures retain baseline. Test separately counts the 365/326 baseline and 48 real demotions, exercises all nine buffs through actual source poll/inner RNG, cooldown and manual combat guard; browser Dark Accurate verifies its real passive one-hit immunity break. New CI pending. No merge/release/deploy.
