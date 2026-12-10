"""Explicit level variants, checked against an existing registered source template.

Only the editable Studio source is repaired. No original map or gameplay stats
are guessed. Registry repairs are backed up and use atomic, checked replacement.
"""
import copy
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import uuid
import xml.etree.ElementTree as ET
from .inventory import xml, xml_value, canonical
from .definitions import SourceDefinitions
from .export_support import spawn_records
from .otbm import sidecars, resolve_sidecar


def level_name(name):
    match = re.fullmatch(r'(.+?)\s+(\d+)(?:\s*[-â€“]\s*(\d+))?', name.strip())
    if not match:
        return name.casefold(), None
    low, high = int(match[2]), int(match[3] or match[2])
    if not 1 <= low <= high <= 255:
        raise ValueError('Level must be 1..255 with minimum <= maximum: ' + name)
    return match[1].casefold(), [low, high]


def signature(root):
    value = copy.deepcopy(root)
    value.attrib.pop('name', None)
    look = value.find('look')
    if look is not None:
        look.attrib.pop('legs', None)
        look.attrib.pop('feet', None)
    return canonical(xml_value(value))


def variant_plan(source, names, runtime_names=None):
    source = Path(source).resolve()
    definitions = SourceDefinitions(source)
    if not definitions.available:
        raise ValueError('Source monster registry/NPC folder unavailable')
    folder = source / 'data/monster'
    registry = folder / 'monsters.xml'
    registered = {}
    for name, references in definitions.monsters.items():
        if len(references) != 1:
            raise ValueError('Ambiguous monster registration: ' + name)
        ref = references[0].replace('\\', '/')
        path = (folder / ref).resolve()
        if not path.is_relative_to(folder) or not path.is_file():
            raise ValueError('Unsafe/missing registered monster definition: ' + name)
        root = definitions.read(path)
        if root.tag != 'monster':
            raise ValueError('Monster registration/root name mismatch: ' + name)
        registered[name] = (path, root)
    # Exact name lookups only, including unregistered files created by Editor.
    unregistered = {}
    for path in sorted(folder.rglob('*.xml')):
        if path == registry or path in {p for p, _ in registered.values()}:
            continue
        try:
            root = definitions.read(path)
        except ValueError:
            continue
        if root.tag == 'monster':
            unregistered.setdefault(root.get('name', '').casefold(), []).append((path, root))
    plans, repairs = {}, []
    for name in sorted(set(names)):
        key = name.casefold()
        base, levels = level_name(name)
        item = registered.get(key)
        if item is None:
            found = unregistered.get(key, [])
            if len(found) != 1:
                raise ValueError('Missing/ambiguous exact source XML: ' + name)
            item = found[0]
        path, root = item
        if levels is None:
            if key not in registered:
                raise ValueError('New species/form needs a gameplay adapter: ' + name)
            continue
        look = root.find('look')
        if look is None or [int(look.get(k, '-1')) for k in ('legs', 'feet')] != levels:
            if key in registered:
                continue  # Preserve native registered spelling/range anomalies exactly.
            raise ValueError('Source XML level attributes disagree with spawn name: ' + name)
        templates = [(n, p, r) for n, (p, r) in registered.items()
                     if n != key and level_name(n)[0] == base and signature(r) == signature(root)]
        # An existing registered variant is already source data. For a new
        # registration require proof that only name/level changed.
        if key not in registered and not templates:
            raise ValueError('New level XML changes source stats/art/skills/loot: ' + name)
        if templates:
            compatible = [t for t in templates if runtime_names is None or t[0] in runtime_names]
            if not compatible:
                if runtime_names is not None and key not in runtime_names:
                    raise ValueError('Source variant has no compiled runtime prototype: '+name)
                continue
            template = sorted(compatible, key=lambda x: x[0])[0][0]
            plans[key] = dict(prototype=template, name=root.get('name'), levels=levels,
                              source=path.relative_to(source).as_posix(), look=dict(look.attrib))
        if runtime_names is not None and key not in runtime_names and key not in plans:
            raise ValueError('Source variant needs a reviewed gameplay adapter: '+name)
        if key not in registered:
            repairs.append(dict(name=root.get('name'), file=path.relative_to(folder).as_posix()))
    definitions.verify()
    return plans, repairs


def repair_registry(source, map_path, backups):
    marker = Path(source) / '.bbtk-editable-source.json'
    if not marker.is_file() or json.loads(marker.read_text(encoding='utf8')) != dict(schema=1,editableSource=True):
        raise ValueError('Studio2 needs an explicitly marked Editable Source copy; Original Source remains read-only')
    refs = sidecars(Path(map_path))
    names = [a['sourceName'] for k, a in spawn_records(resolve_sidecar(Path(map_path), refs['spawn'])) if k == 'monster']
    create_missing_variants(source, names, backups)
    plans, repairs = variant_plan(source, names)
    if not repairs:
        return dict(status='PASS', added=[], variants=plans)
    registry = Path(source).resolve() / 'data/monster/monsters.xml'
    raw = registry.read_bytes()
    root = xml(registry)
    for row in repairs:
        ET.SubElement(root, 'monster', row)
    updated = ET.tostring(root, encoding='utf-8', xml_declaration=True)
    saved = Path(backups) / ('source-registry-' + uuid.uuid4().hex)
    saved.mkdir(parents=True, exist_ok=False)
    (saved / 'monsters.xml').write_bytes(raw)
    for row in repairs:
        p = Path(source) / 'data/monster' / row['file']
        target = saved / row['file']
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(p, target)
    receipt = dict(status='PASS', added=repairs, before=hashlib.sha256(raw).hexdigest(),
                   after=hashlib.sha256(updated).hexdigest(), backup=str(saved))
    (saved / 'repair.json').write_text(json.dumps(receipt, indent=2), encoding='utf8')
    if registry.read_bytes() != raw:
        raise ValueError('Source registry changed concurrently; no repair applied')
    temporary = registry.with_suffix('.studio-' + uuid.uuid4().hex + '.tmp')
    temporary.write_bytes(updated)
    try:
        os.replace(temporary, registry)
    finally:
        temporary.unlink(missing_ok=True)
    return dict(receipt, variants=plans)


def create_missing_variants(source, names, backups):
    """Clone only an unambiguous native level template, never a new species.

    Existing XML is never overwritten, including malformed definitions. The
    registry repair is a separate checked transaction; an interrupted run may
    leave a valid unregistered XML which the next run can register safely.
    """
    source = Path(source).resolve()
    defs = SourceDefinitions(source)
    folder = source / 'data/monster'
    roots = []
    existing_names = set()
    for path in folder.rglob('*.xml'):
        if path.name == 'monsters.xml': continue
        try:
            root = defs.read(path)
        except ValueError:
            # A malformed file at the exact intended filename remains an
            # obstruction, never permission to overwrite it.
            continue
        if root.tag == 'monster':
            existing_names.add(root.get('name','').casefold())
            if root.get('name','').casefold() in defs.monsters:
                roots.append((path, root))
    for name in sorted(set(names)):
        base, levels = level_name(name)
        if name.casefold() in existing_names or name.casefold() in defs.monsters:
            continue
        if not levels or not re.fullmatch(r"[\w .'-]+", base):
            raise ValueError('New species/form cannot be generated: '+name)
        candidates = [(p,r) for p,r in roots if level_name(r.get('name',''))[0] == base
                      and level_name(r.get('name',''))[1] is not None]
        if not candidates or len({signature(r) for _,r in candidates}) != 1:
            raise ValueError('No unambiguous source level template: '+name)
        path, prototype = sorted(candidates,key=lambda v:v[0].as_posix())[0]
        root = copy.deepcopy(prototype)
        root.set('name', name)
        look = root.find('look')
        if look is None: raise ValueError('Source template has no look')
        look.set('legs',str(levels[0]));look.set('feet',str(levels[1]))
        target = folder / 'level' / (name+'.xml')
        if target.exists():
            raise ValueError('Existing definition cannot be overwritten: '+str(target))
        saved = Path(backups) / ('source-variant-'+uuid.uuid4().hex)
        saved.mkdir(parents=True,exist_ok=False)
        shutil.copyfile(path,saved/'prototype.xml')
        shutil.copyfile(folder/'monsters.xml',saved/'monsters.xml')
        raw = ET.tostring(root,encoding='utf8',xml_declaration=True)
        (saved/'creation.json').write_text(json.dumps(dict(name=name,prototype=path.relative_to(source).as_posix(),
            created=target.relative_to(source).as_posix(),sha256=hashlib.sha256(raw).hexdigest()),indent=2),encoding='utf8')
        target.parent.mkdir(parents=True,exist_ok=True)
        with target.open('xb') as stream:stream.write(raw)


def source_hashes(source):
    source = Path(source).resolve()
    files = {}
    for folder in ('data', 'OTClient/data/things/854'):
        for path in sorted((source / folder).rglob('*')):
            if path.is_file() and path.suffix.lower() in ('.xml', '.lua', '.otb', '.dat', '.spr'):
                if not path.resolve().is_relative_to(source) or path.is_symlink():
                    raise ValueError('Redirected source resource refused')
                files[path.relative_to(source).as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
    if not files or 'data/monster/monsters.xml' not in files:
        raise ValueError('Source resource manifest incomplete')
    return files


def verify_source(receipt, source=None):
    expected = receipt.get('sourceFiles')
    if expected is not None and source_hashes(source or receipt['sourceRoot']) != expected:
        raise ValueError('Source definitions/resources changed after Build Test; rebuild first')
