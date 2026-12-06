"""Conservative review of structured runtime bindings; never rewrites guards."""
from pathlib import Path
import collections
import hashlib
import json
import sqlite3


def check_bindings(previous, current, repository, limit=2000):
    repository = Path(repository).resolve()
    old = sqlite3.connect(f'file:{Path(previous).resolve().as_posix()}?mode=ro', uri=True)
    new = sqlite3.connect(f'file:{Path(current).resolve().as_posix()}?mode=ro', uri=True)
    findings, counts, proofs, anchors = [], collections.Counter(), {}, []

    def report(severity, code, source, **details):
        counts[severity] += 1
        if len(findings) < limit:
            findings.append(dict(severity=severity, code=code, source=source, **details))

    def read(relative):
        path = (repository / relative).resolve()
        if not path.is_relative_to(repository) or not path.is_file():
            report('WARNING', 'BINDING_DATA_UNAVAILABLE', relative)
            return None
        raw = path.read_bytes()
        proofs[path] = hashlib.sha256(raw).hexdigest()
        value = json.loads(raw)
        if not isinstance(value, dict):
            raise ValueError('Invalid runtime binding document: ' + relative)
        return value

    def point(source, position, identifier):
        if (not isinstance(position, list) or len(position) != 3 or any(type(n) is not int for n in position)
                or not 0 <= position[0] <= 65535 or not 0 <= position[1] <= 65535 or not 0 <= position[2] <= 15):
            raise ValueError('Invalid runtime binding coordinate in ' + source)
        identity = ','.join(map(str, position))
        anchors.append((source, identifier, identity))

    try:
        old_manifest = json.loads(old.execute('SELECT payload FROM manifest').fetchone()[0])
        new_manifest = json.loads(new.execute('SELECT payload FROM manifest').fetchone()[0])
        if old_manifest.get('normalization') != 2 or new_manifest.get('normalization') != 2:
            raise ValueError('Rebuild semantic inventories before checking runtime bindings')
        before = old_manifest['files']['map']['sha256']
        after = new_manifest['files']['map']['sha256']
        for relative, field in [('assets/source-rules.json', 'tiles'),
                                ('assets/depot-places-036.json', 'depots'),
                                ('assets/map-chests-036/chests.json', 'containers')]:
            value = read(relative)
            if value is None:
                continue
            if not isinstance(value.get(field), dict if field == 'tiles' else list):
                raise ValueError('Invalid runtime binding entries: ' + relative)
            expected = value.get('sourceMapSha256') or value.get('source', {}).get('data/world/poke.otbm')
            if expected != before:
                report('BLOCKED', 'BINDING_BASELINE_HASH_MISMATCH', relative,
                       expected=expected, baseline=before)
            elif before != after:
                report('WARNING', 'BINDING_REBASE_REQUIRED', relative, baseline=before, candidate=after)
            if field == 'tiles':
                for key in value[field]:
                    point(relative, list(map(int, key.split(','))), key)
            else:
                for index, row in enumerate(value[field]):
                    if not isinstance(row, dict) or 'pos' not in row:
                        raise ValueError('Invalid runtime binding row: ' + relative)
                    point(relative, row['pos'], row.get('key', str(index)))
        services = read('assets/services.json')
        if services is not None:
            if not isinstance(services.get('pcs'), list):
                raise ValueError('Invalid PC binding list')
            for row in services.get('pcs', []):
                if not isinstance(row, dict) or any(k not in row for k in ('id', 'x', 'y', 'z')):
                    raise ValueError('Invalid PC binding')
                point('assets/services.json', [row[k] for k in ('x', 'y', 'z')], row['id'])
        for source, identifier, identity in anchors:
            old_tile = old.execute("SELECT digest FROM objects WHERE kind='tile' AND identity=?", (identity,)).fetchone()
            new_tile = new.execute("SELECT digest FROM objects WHERE kind='tile' AND identity=?", (identity,)).fetchone()
            if old_tile != new_tile:
                report('BLOCKED', 'BOUND_TILE_CHANGED_REQUIRES_REVIEW', source,
                       identifier=identifier, position=identity, removed=new_tile is None)
            elif old_tile is None:
                report('WARNING', 'BINDING_TILE_ABSENT_IN_BASELINE', source, identifier=identifier, position=identity)
        for path, expected in proofs.items():
            if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                raise ValueError('Runtime binding data changed during analysis')
        return dict(status='BLOCKED' if counts['BLOCKED'] else 'WARNING' if counts['WARNING'] else 'PASS',
                    counts=dict(counts), findings=findings, checkedAnchors=len(anchors),
                    detailTruncated=sum(counts.values()) > limit,
                    files={p.relative_to(repository).as_posix(): h for p, h in proofs.items()},
                    runtimeWritten=False, reconciled=False,
                    limitations=['Structured collision, depot, container and PC bindings only; no automatic rebase.',
                                 'Hardcoded NPC placement adapters, Gym, travel, quest reachability and save tokens remain pending.',
                                 'A changed protected tile requires review even when the edit might be harmless.'])
    finally:
        old.close()
        new.close()
