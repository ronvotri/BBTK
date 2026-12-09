"""Relocatable Studio configuration, OS-owned build lock and readable reports."""
from contextlib import contextmanager
import datetime
import hashlib
import json
import os
from pathlib import Path
import shutil
import sys

PATH_KEYS = ('repository','source','map','baseline','builds','backups','runtime','history','editor')


def load_config(studio):
    studio = Path(studio).resolve()
    config = json.loads((studio / 'studio-config.json').read_text(encoding='utf8'))
    for name in PATH_KEYS:
        if name in config:
            path = Path(config[name])
            config[name] = str(path.resolve() if path.is_absolute() else (studio / path).resolve())
    config['studio'] = str(studio)
    return config


@contextmanager
def build_lock(folder):
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / '.studio-build.lock'
    # OS releases the byte/flock on process death. The retained lock file is
    # harmless; unlike a PID-file it cannot strand the next run after a crash.
    with path.open('a+b') as stream:
        stream.seek(0, 2)
        if stream.tell() == 0:
            stream.write(b'0'); stream.flush()
        stream.seek(0)
        try:
            if os.name == 'nt':
                import msvcrt
                msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as error:
            raise ValueError('Một Build Test khác đang chạy. Chờ hoàn tất; không xóa file khóa.') from error
        try:
            yield
        finally:
            stream.seek(0)
            if os.name == 'nt':
                msvcrt.locking(stream.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(stream, fcntl.LOCK_UN)


def environment(config):
    checks = {name: shutil.which(name) for name in ('node','git')}
    checks['python'] = sys.executable
    try:
        import PIL
        checks['Pillow'] = PIL.__version__
    except ImportError:
        checks['Pillow'] = None
    for key in ('map','baseline','repository','source'):
        checks[key] = config[key] if Path(config[key]).exists() else None
    if any(value is None for value in checks.values()):
        raise ValueError('Thiếu công cụ/tài nguyên: ' + ', '.join(k for k,v in checks.items() if v is None))
    return dict(status='PASS', paths=checks)


def vietnamese_report(build):
    root = Path(build)
    report = json.loads((root / 'analysis/changes.json').read_text(encoding='utf8'))
    lines = ['BÁO CÁO THAY ĐỔI MAP BBTK', 'Thời gian: '+datetime.datetime.now().astimezone().isoformat(), '']
    kinds = {'monster':'Pokémon','npc':'NPC','spawn':'Nhóm spawn','tile':'Ô địa hình','metadata':'Thông tin map'}
    actions = {'added':'Thêm','removed':'Xóa','modified':'Thay đổi'}
    for key, count in report['summary'].items():
        kind, action = key.split(':')
        lines.append(actions.get(action,action)+' '+kinds.get(kind,kind)+': '+str(count))
    lines += ['', 'Chi tiết (thêm/xóa không tự coi là cùng một cá thể di chuyển):']
    # Exact diff schema is retained in JSON. Text adds actor names, coordinates,
    # level and respawn rather than making the owner decode opaque payloads.
    for change in report.get('changes', report.get('details', [])):
        kind, action = change['kind'], change['change']
        if kind in ('monster','npc'):
            def describe(value):
                if not value:return 'không có'
                attrs=value['attributes']
                return (attrs['name']+' · X'+str(value['x'])+' Y'+str(value['y'])+' Z'+str(value['z'])
                        +' · hồi sinh '+str(value['respawn'])+' giây · bán kính '+str(value['radius']))
            lines.append(actions[action]+' '+kinds[kind]+': '+describe(change.get('before'))+' → '+describe(change.get('after')))
        elif kind == 'tile':
            lines.append(actions[action]+' địa hình tại '+change['identity'])
        else:
            lines.append(actions.get(action,action)+' '+kinds.get(kind,kind)+' tại '+change['identity'])
    for filename in ('runtime-validation.json',):
        path = root / filename
        if path.is_file():
            value = json.loads(path.read_text(encoding='utf8'))
            lines += ['', 'Va chạm/runtime: '+value['status']]
            lines.extend(json.dumps(row, ensure_ascii=False) for row in value.get('findings', []))
    lines += ['', 'JSON đầy đủ: '+str(root / 'analysis/changes.json'),
              'PASS đầy đủ chỉ khi có build-test.json; bản lỗi không thay game Local.']
    (root / 'BAO-CAO-MAP.txt').write_text('\n'.join(lines)+'\n', encoding='utf8')


def prepare_editor(config):
    studio = Path(config['studio'])
    editor = Path(config.get('editor', studio / 'Editor'))
    profile = editor / 'profile-settings/BBTK/DME-LoadProfile.ini'
    raw = profile.read_text(encoding='utf8')
    import re
    def decode(value):
        return json.loads(json.loads(value))
    def encode(value):
        return json.dumps(json.dumps(value, ensure_ascii=False, separators=(',',':')), ensure_ascii=False)
    values = {}
    for key in ('clientProfilesJson','bbtkMapSyncJson','mapProfilesJson'):
        match = re.search('^'+key+'=(.*)$', raw, re.M)
        if not match:
            raise ValueError('Editor profile missing '+key)
        values[key] = decode(match[1])
    client = values['clientProfilesJson']['profiles']['bbtk854']
    client['folder'] = (studio / 'Client').as_posix()
    for key, name in [('dat','Tibia.dat'),('spr','Tibia.spr'),('otb','items.otb'),('xml','items.xml')]:
        client['files'][key] = (studio / 'Client' / name).as_posix()
    sync = values['bbtkMapSyncJson']
    for name in PATH_KEYS:
        if name in sync:
            sync[name] = Path(config[name]).as_posix()
    sync['analysis'] = Path(config['builds']).as_posix()
    # Manual Local button is the single build owner. No queued automatic save
    # worker can race a publish or open a half-finished candidate.
    sync.update(autoBuild=False, autoActivate=False, python=Path(sys.executable).as_posix(), policy=config.get('policy','lossless-editor-save-v1'))
    alias = sync.get('testEntryAlias')
    target = Path(config['runtime']) / 'game/index.html'
    if alias and Path(alias).resolve() != target.resolve():
        sync.pop('testEntryAlias', None)
    values['mapProfilesJson'][Path(config['map']).as_posix()] = 'bbtk854'
    for key, value in values.items():
        raw = re.sub('^'+key+'=.*$', lambda _:key+'='+encode(value), raw, flags=re.M)
    if raw != profile.read_text(encoding='utf8'):
        backup = studio / 'Backups' / ('editor-profile-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')+'.ini')
        backup.parent.mkdir(exist_ok=True, parents=True)
        shutil.copyfile(profile, backup)
        profile.write_text(raw, encoding='utf8')
    return editor / 'DME.exe'
