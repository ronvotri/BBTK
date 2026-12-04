# Cloud quest evidence audit — 2026-12-04

Base: `74e83d028fe1ad5ac086f1f500802b3341bd3ccb` (local development branch; runtime `90828d14ee12b0e9f8d213ce4e69d6a29c9942c2`, CI175 and publication c7fb3711 recorded in SOURCE-SIZE-KEYS-036.md). No game runtime, save, source archive, original map, release or public web changes.

## Independent checks

Run `node tools/audit-cloud-quest-ledger.cjs` from a complete checkout. It cross-checks the committed local source inventory against the packed raw sources, their checksums, the campaign's literal stage declarations, NPC ledger and original-map chest evidence. It does not need the private local source folder or read private saves. The six negative fixtures deliberately mutate in-memory evidence only.

At this base the GitHub-readable metadata cross-check was executed: 1146 inventory paths, 7 campaign missions, 31 NPC ledger paths (no hash mismatch), 7 chest registrations (5 original placements, 2 absent). Six negative fixtures rejected. This is not a fresh original-source inventory scan and not a route test. The full archive-byte audit still needs execution in a complete checkout/CI; Git clone in the chat container failed DNS resolution. Prior local CI175 is not this branch's CI.

## Evidence boundary and next source request

- Original `quests.xml` is represented by a hash in the local inventory (`ed9f62f0ef2fc1851268cb2f33ab2e4010081925d38b9acd5d446d5632212936`); the original-library exporter does not explicitly preserve that file. Audit reports whether the actual raw bytes are present in the two packs, not merely whether a local hash exists. Request only the approved gameplay XML and relevant NPC definition/script files if still missing. Do not recreate XML from the summary.
- Eltie storage50005 has a known XML end2 versus Lua final5 conflict; keep stage5 and check raw Lua. Oak is an eighth Web guide only. Existing NPC teams/locations remain offline adapters where original definitions are missing.
- UID1000 and55003 are absent in the raw map ledger. Venom is an owner-confirmed Web binding at1273,964,9, SID1748. UID1000 is still unplaced/incomplete; no reward invented. 24 original outfit writers unverified, including132 with its separately approved all-current-Gym adapter; other23 not granted.
- No new claim about the original Helix helper, missing Gym rewards, or clan tasks. Full source equivalence is not inferred from hashes or coverage.

CI should run this separate audit, npm test, focused quest browsers, then npm run test:browser. Real routes and headless fixtures are separate evidence; no physical phone tested. Keep all changes on cloud/quests-parallel-036; cherry-pick/review only after owner agreement. No deploy. Do not modify the local branch's renderer/movement/key/GM work. The new audit is not wired into package.json to avoid overlapping local test configuration.
