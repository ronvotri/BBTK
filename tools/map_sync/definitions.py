"""Exact source registry lookups. No species aliases or gameplay stats invented."""
from pathlib import Path, PureWindowsPath
import hashlib
import xml.etree.ElementTree as ET
from .inventory import xml


class SourceChangedError(ValueError):
    pass


class SourceDefinitions:
    def __init__(self, source):
        self.source = Path(source).resolve()
        self.monsters = {}
        self.npcs = {}
        self.npc_names = {}
        self.cache = {}
        self.hashes = {}
        registry = self.source / 'data/monster/monsters.xml'
        folder = self.source / 'data/npc'
        self.available = registry.is_file() and folder.is_dir()
        if not self.available:
            return
        root = self.read(registry)
        if root.tag != 'monsters':
            raise ValueError('Unexpected monster registry root')
        for row in root:
            if row.tag != 'monster':
                raise ValueError('Unexpected monster registration element')
            name = row.get('name', '').strip().casefold()
            if not name or not row.get('file'):
                raise ValueError('Incomplete monster registration')
            self.monsters.setdefault(name, []).append(row.get('file'))
        for path in sorted(folder.glob('*.xml')):
            self.npcs.setdefault(path.stem.casefold(), []).append(path)
            try:
                definition = self.read(path)
            except SourceChangedError:
                raise
            except ValueError:
                # Malformed used definitions are reported by check(); an
                # unrelated source file is not an invented map dependency.
                continue
            name = definition.get('name', '').strip().casefold()
            if name:
                self.npc_names.setdefault(name, []).append(path)

    def read(self, path):
        path = path.resolve()
        if not path.is_relative_to(self.source):
            raise ValueError('Source definition escapes Original Source')
        before = hashlib.sha256(path.read_bytes()).hexdigest()
        if path in self.hashes and self.hashes[path] != before:
            raise SourceChangedError('Source definition changed during validation')
        try:
            value = xml(path)
        except (ValueError, ET.ParseError) as error:
            # xml() rejects DTD and malformed XML; no fallback decoding or repair.
            raise ValueError('Malformed source definition: ' + path.relative_to(self.source).as_posix()) from error
        if hashlib.sha256(path.read_bytes()).hexdigest() != before:
            raise SourceChangedError('Source definition changed while being read')
        self.hashes[path] = before
        return value

    def check(self, kind, name):
        key = kind, name.strip().casefold()
        if key in self.cache:
            return self.cache[key]
        paths = []
        problem = None
        if kind == 'monster':
            references = self.monsters.get(key[1], [])
            if len(references) != 1:
                problem = 'SOURCE_MONSTER_NOT_REGISTERED' if not references else 'SOURCE_MONSTER_REGISTRATION_AMBIGUOUS'
            else:
                ref = references[0].replace('\\', '/')
                if PureWindowsPath(ref).drive or PureWindowsPath(ref).root or '..' in ref.split('/'):
                    problem = 'SOURCE_DEFINITION_UNSAFE_PATH'
                else:
                    paths = [self.source / 'data/monster' / ref]
        else:
            # Spawn files commonly use the XML filename stem (Nurse) rather
            # than display name (Nurse Joy). Prefer that exact registered file.
            paths = self.npcs.get(key[1]) or self.npc_names.get(key[1], [])
            if len(paths) != 1:
                problem = 'SOURCE_NPC_DEFINITION_MISSING' if not paths else 'SOURCE_NPC_DEFINITION_AMBIGUOUS'
        if not problem:
            path = paths[0].resolve()
            if not path.is_relative_to(self.source):
                problem = 'SOURCE_DEFINITION_UNSAFE_PATH'
            elif not path.is_file():
                problem = 'SOURCE_DEFINITION_FILE_MISSING'
            else:
                try:
                    definition = self.read(path)
                    if definition.tag != kind:
                        problem = 'SOURCE_DEFINITION_WRONG_ROOT'
                except SourceChangedError:
                    raise
                except ValueError:
                    problem = 'SOURCE_DEFINITION_MALFORMED'
        self.cache[key] = problem
        return problem

    def verify(self):
        for path, expected in self.hashes.items():
            if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                raise SourceChangedError('Original Source definition changed during validation')

    def evidence(self):
        return dict(available=self.available, checkedNames=len(self.cache),
                    files={p.relative_to(self.source).as_posix(): digest for p, digest in self.hashes.items()},
                    scope='Exact source XML registration/file/root only; not runtime species, sprites or quest handler parity.')
