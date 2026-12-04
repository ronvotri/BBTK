# Map paging and atlas crop performance — candidate 0.1.36

## Paging
The original pack keeps 1,153,893 tiles across 16 floors, decoded on demand into 32×32 chunks. The existing around() policy requests a 3×3 neighborhood across visible floors on each successful move. This change skips async load calls for already decoded and absent chunks, preserves visible floors and transition travel checks and the existing 96-chunk pruning policy, shares pending decodes, and removes failed in-flight entries so valid subsequent loads can retry. Runtime counters separate actual decodes, shared decodes, errors and ready-region requests. No new save fields. Tests intentionally corrupt one unloaded chunk in memory, restore the original bytes, retry concurrently, and compare cell count against the independently decoded original. Twelve ready requests should add zero new decompressions.

## Crops
Base atlas map sprites used a 384-entry insertion-order crop cache with no RGBA byte cap. Reuse BBTKNativeWorld.Cache: LRU, 384 entries, 8 MiB decoded RGBA, free evicted canvas backing store; oversize crops are rendered uncached, no downsampling or atlas filtering changes. Browser test exercises original 32×32 crops and keeps one hot crop in use through a cache-sized workload, checks pixel-exact eviction/recrop and memory bounds. Native sheet/cell caps remain separate. Original atlases are still decoded at startup; this is not total browser memory or FPS certification.

## Next gates
Run full CI and inspect browser artifact counters. Review combat effect rendering and PMD image pruning with a dense scene, then test actual physical phones (portrait/landscape, thermal, repeated region travel, crowded combat). No gameplay changes, save version changes, merge or deploy. CI pending.

## CI #94 result

Full logic/browser/artifacts PASS; 12 ready requests added zero new chunk decodes; one intentional corrupt load recovered, concurrent decode dedup passed. Actual atlas crop stress: 384 entries, 1,572,864 decoded RGBA bytes, hot retained, evicted backing store released, recrop identical. This is only the atlas crop cache, not total browser RAM. Deploy skipped.
