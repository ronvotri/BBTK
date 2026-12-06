# Local DME BBTK setup —2026-12-06

Owner requested a modern editor, BBTK profile, actual open/Save As tests and preservation of the original map. No map edit or new creature placement was authorized as part of setup.

- Installed portable DME1.1.58 from dewral/DewralMapEditor release1.0 in `E:/BBTK-Map-Editor-854/DME/DewralMapEditor-windows-x64`. Download SHA256 matches the release checksum:94966d62fb07b7a236fa239374edfa2f32be6812d8f47df94d14b4fe751885c7.
- The dedicated `BBTK 8.54 custom` classic profile uses local copied DAT/SPR/items.otb/items.xml. Actual GUI Validate files passed:61977 sprites,10171 item definitions. No Canary conversion, DAT rewrite or item ID migration.
- Custom profile resource `data/BBTK854/creatures.xml` has433 definitions/aliases from registered monster and original NPC XML:379 monster definitions/aliases and54 NPC definitions/aliases. All270 creature names actually placed in source spawn.xml resolve. This does not add spawns or extend the Kanto Web gameplay roster.
- Actual DME GUI showed native Pokémon sprites and Delia Ketchum/Mr.Mime at their source coordinates. Show creatures is enabled; special-zone labels were hidden with C because they occluded NPC art.
- A Desktop shortcut `DME BBTK.lnk` opens the application. Owner working copy: `E:/BBTK-Map-Editor-854/Working/poke.otbm`. The original server on D: remains read-only.

## Open/save evidence

Input map was byte-identical to the original `poke.otbm` hash dbb51b8fd94ee19023af3ab997d7fe6e369eef158f226c3c476d5cd1c8ccd25c. Actual Save As produced `DME-Test/Output/poke-dme-roundtrip.otbm`. An independent escaped-OTBM parser compared1,153,893 coordinate-indexed tiles, preserving ordered item/container hierarchies and typed attributes. Zero added, removed or changed tiles;1,395,949 item instances,19 marked UID/AID items and9 towns match. The map header/version/dimensions remain unchanged. The serialized file is larger and its editor description differs; byte equality is not claimed.

The saved file reopened successfully after a manual application restart. Earlier Close Map/reopen in the same session left DME's startup overlay at0%; record this actual third-party editor issue rather than calling all DME workflows certified. Distinct Working-file open subsequently succeeded. Raw terrain/creature rendering and open/save were observed on the actual local desktop; source NPC scripts/gameplay were not executed by this editor test.

## XML caveats

DME rewrites sidecars. Counts remain2159 spawn groups,3097 monsters,83 NPCs and71 houses. Creature names, absolute world positions and spawn-time attributes match, as do the multiset of spawn centers/radii. However, DME reassigns some overlapping groups' children: parent grouping is not semantically identical. All71 house size fields are recalculated; other house fields match. The Working directory therefore starts with the original spawn.xml and house.xml. For terrain-only integration, preserve these exact original XML files or explicitly review any intended spawn/house edit; do not blindly replace source sidecars with DME-generated ones.

Before and after GUI work, SHA256 of original D:/3rd bbtk lvl/data/world/poke.otbm,spawn.xml,house.xml matched. No source database, account data or private saves were accessed. Local client binaries, editor distribution, map copies and generated creature tables stay outside Git/Web. Only documentation and sanitized validation metadata are committed. Native extraction/re-export of future owner map edits remains a separate asset-branch task with quest/fingerprint checks.

See `E:/BBTK-Map-Editor-854/HUONG-DAN-DME.txt`, local `DME-Test/roundtrip-audit.json` and [validation](generated/dme-setup-validation-036.json). No edited map was deployed.
