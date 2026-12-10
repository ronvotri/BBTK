# Build 28 field tool inventory sprites

Original PNG bytes from [PokeAPI/sprites](https://github.com/PokeAPI/sprites/tree/master/sprites/items), embedded locally so no gameplay network connection is required. Original artwork belongs to its respective rights holders; no claim of newly authored art or license to commercialize the Pokémon assets.

| BBTK ID | Source file | Git blob SHA |
|---|---|---|
| 2120 | escape-rope.png | `108a48a087e22ce87f4e5d48e1df6ae8fb91c9cf` |
| 13088 | old-rod.png | `d2cdfcae28c7739170542bb08ffb41a0fa51b445` |
| 13089 | good-rod.png | `3192882eb820a13e20c6928c8adf906d7c94c7f8` |
| 13090 | super-rod.png | `3847d3e393aacbea2e355aedc1b13a16f47a6305` |
| 13091 | fishing-rod.png | `0f258bf233fd81d10dab21e0353889cbb2e9194d` |

Master Rod is a BBTK-specific tier: the official generic Fishing Rod image is reused only as its visual identifier. Item IDs, original source data, and quests stay unchanged.

## Owner replacement — 2026-12-10

Owner supplied four transparent WebP sprites. Three 512x512 rods and one 160x160 rope were converted to 32x32 RGBA PNG using nearest-neighbor; fully transparent pixels normalized, no redraw or recoloring. Source order maps brown -> Old, green -> Good, blue/yellow -> Super, rope -> Rope. Master Rod remains the existing 30x30 Fishing Rod PNG from PokeAPI because no fourth rod sprite was supplied.

| Item | Source upload | SHA-256 of runtime PNG |
|---|---|---|
| 13088 | image(20261210-071059).webp | `16c6e6844538625d61c511c13876405786290156a1e41ab7a4adde7ab074f1d6` |
| 13089 | image(20261210-071110).webp | `49dda86d75134206615a5586b257bf64c7f1c20d2e1f3147db60140ea3d22585` |
| 13090 | download.webp | `a8d8ea48c0c60fb5b1ab187e6c8536eb07842753e413deaedfb818142d8e1e02` |
| 2120 | download(1).webp | `80fe23da8bc53db53e649802b7b71cc6cbe6d9032cb2b63972b4034d12a425e9` |

## Master Rod owner replacement

The owner subsequently supplied `image(20261210-071553).webp` (360x360 RGBA), explicitly chosen for Master Rod. Normalized to 32x32 RGBA PNG using nearest-neighbor, transparent pixels normalized; no redrawing. Supersedes the earlier temporary Fishing Rod icon. Runtime SHA-256: `922c2883088bbd1da9e7c6482b7cbcfaece43e9196c4803557ed8cd80ab0f0b5`. All five tools now use owner-supplied sprites.
