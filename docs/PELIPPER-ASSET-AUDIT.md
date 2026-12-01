# Pelipper Town local asset audit

Owner supplied E:/PelipperTown.Mod. Read-only inspection found Pelipper Town1.2.7 by AlexanderVerde. No DLL execution, source modification or game launch. Machine-readable counts and hashes: [generated/pelipper-asset-audit.json](generated/pelipper-asset-audit.json).

- trainer_joey.png is64×128, with10 additional flattened candidate sheets. These can support selecting a whole preset; they are not the original separated farmer/skin/hair/shirt/pants layers required for deep character customization.
- rideable_species.json contains121 mount configurations,18 CanTraverseWater and46 CanFlyOverWater entries, per-facing and optional moving rider offsets. These are traversal capabilities, not121 separate riding animations or18 dedicated swimming sheets.
- kanto_species.json contains148 profiles. Charizard and Lapras atlases have authored walk/idle/attack/hurt/sleep/shoot/charge clips. Both examples specify four distinct visual direction rows, mapped to eight movement directions; do not claim eight unique views from the layout label alone.
- Existing BBTK source currently has19 ride,17 fly and38 Surf outfit mappings; all74 have exported sheets. Only4 Surf sheets have multiple frames. Future layered rider rendering can use Pelipper's moving Pokémon art to replace static poses after per-species alignment tests. Do not simply substitute a Stardew sheet for the native combined rider outfit.

The packaged THIRD_PARTY_NOTICES.md identifies trainer composites as derivative Stardew Valley artwork and calls for distribution permission; it does not provide raw farmer customization layers or a redistribution grant for those textures. Only this factual audit was added to BBTK, not the mod artwork. Preserve contributor histories and resolve the actual asset permissions before any public asset import. A future asset import must remain separate from gameplay/UI work.

Feasible next implementation: original or properly authorized layered trainer presets, stable foot anchor, renderer-selected walking/riding/Surf/flying poses, per-direction rider offsets, and visual checks of front/back overlap. Keep eight-way collision, current movement speed, legacy saves and approved original loading artwork.
