# PMD fallback animation cache lifetime — candidate 0.1.36

The fallback animation images use spriteImages and pmdUsage. Before this change, startup-preloaded sheets were not always registered in pmdUsage; pruning removed references but did not detach the image source/handlers, and a late error callback could remove a newer replacement. All preloaded PMD sheets are now registered. Retain the same 60-second idle timeout and 10-second scan, and existing nearby living/catchable and team protection; protect the summoned current form (e.g. Transform) as well. When expired and unprotected, clear source/handlers and remove usage/image references. Remove orphan usage entries, guard callbacks by image identity. This targets the PMD fallback path, not the primary original native outfit cache; no new hard memory cap or total RAM claim. Permanent atlas/ball/field/NPC images unaffected. No new save fields.

Browser fixture inserts synthetic image entries with controlled timestamps, verifies actual preloads tracked if present, stale replacement guard, expired source detached, recent and team retained, orphan removed. Counters describe object cleanup only; physical memory reclamation is controlled by browser. Existing real map/native outfit tests continue to run. Parent CI #95 pending at authoring. No merge or deploy.

## Integration

CI #95 on combat-only parent failed the Seed Rain browser fixture. Preserve ec2e080 and add deterministic viewport regression correction as descendant. Both changes will be tested together in next full CI, no merge or deploy.

## CI #96 result

Full suite PASS; five actual PMD preloads registered; controlled expired image released, hot/team retained, orphan removed and replacement protected. This verifies lifecycle, not total browser RAM. Deploy skipped.
