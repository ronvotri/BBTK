"""Studio World v3 town anchors and house footprints. No ownership or rent logic."""
from pathlib import Path
import hashlib
import json
from .inventory import xml, xml_value
from .otbm import resolve_sidecar, sidecars


def stored(db):
    result = {'town': {}, 'house': {}}
    for kind, key, payload, digest in db.execute(
            "SELECT kind,identity,payload,digest FROM objects WHERE kind IN ('town','house')"):
        if hashlib.sha256(payload.encode()).hexdigest() != digest:
            raise ValueError('Inventory payload checksum mismatch')
        result[kind][key] = json.loads(payload)
    return result


def houses(path):
    ref = sidecars(path).get('house')
    result = {}
    if ref:
        tree = xml(resolve_sidecar(path, ref))
        if tree.tag != 'houses':
            raise ValueError('Sai định dạng house.xml')
        for h in tree:
            key = h.get('houseid', h.get('id'))
            if not key or key in result:
                raise ValueError('Thiếu hoặc trùng ID nhà')
            result[key] = xml_value(h)
    return result


def number(value, label, high=4294967295, low=0):
    if not str(value).isascii() or not str(value).isdecimal() or not low <= int(value) <= high:
        raise ValueError(f'{label} không hợp lệ ({value})')
    return int(value)


def project(old, current, cells, walk):
    towns, homes, notes = [], [], []
    for kind, title in [('town','thị trấn'), ('house','nhà')]:
        missing = old[kind].keys() - current[kind].keys()
        if missing:
            raise ValueError(f'Không được xóa {title} gốc {sorted(missing)}')
        for k in current[kind]:
            if str(number(k, title, low=1)) != k:
                raise ValueError(f'Mã {title} không chuẩn {k}')
    for key, row in sorted(current['town'].items()):
        before = old['town'].get(key)
        pos = [number(row[a], 'Tọa độ thị trấn '+key, limit) for a,limit in zip('xyz',(65535,65535,15))]
        if row != before:
            if row.get('extra') or row.get('children') or (before and (before.get('extra') or before.get('children'))):
                raise ValueError('Thị trấn có dữ liệu mở rộng chưa hỗ trợ '+key)
            if not row['name'].strip() or row['name'].encode().hex() != row['nameBytes']:
                raise ValueError('Tên thị trấn cần dùng UTF-8 '+key)
            if not walk(tuple(pos)):
                raise ValueError(f'Thị trấn {key} thiếu nền đi được tại {pos}')
        towns.append(dict(id=int(key), name=row['name'], pos=pos, authored=row!=before))
    orphan = cells.keys()-current['house'].keys()
    if orphan:
        raise ValueError('Ô nhà thiếu hồ sơ house.xml '+str(sorted(orphan)))
    for key, row in sorted(current['house'].items()):
        a = row['attributes']
        before = old['house'].get(key)
        changed = row != before
        if changed and (row['tag']!='house' or row['children'] or row['text'] or row['tail']
                        or set(a)-set('name houseid id entryx entryy entryz rent townid size'.split())
                        or not a.get('name','').strip() or ('houseid' in a and 'id' in a)):
            raise ValueError('Hồ sơ nhà không hợp lệ hoặc có thuộc tính chưa hỗ trợ '+key)
        group = number(a['townid'],'Thị trấn của nhà '+key)
        if changed and str(group) not in current['town']:
            raise ValueError(f'Nhà {key} tham chiếu thị trấn không tồn tại {group}')
        entry = [number(a['entry'+axis],'Cửa nhà '+key,limit) for axis,limit in zip('xyz',(65535,65535,15))]
        tiles = sorted(cells.get(key,[]))
        if changed and any(entry) and not walk(tuple(entry)):
            raise ValueError(f'Cửa nhà {key} thiếu nền đi được tại {entry}')
        if changed and (not tiles or not any(entry)):
            notes.append(dict(code='HOUSE_WITHOUT_ENTRY' if tiles else 'EMPTY_HOUSE', id=int(key)))
        homes.append(dict(id=int(key),name=a['name'],townId=group,entry=entry if any(entry) else None,
                          rent=number(a.get('rent','0'),'Tiền thuê nhà '+key),
                          size=number(a.get('size','0'),'Diện tích nhà '+key),tiles=tiles))
    return dict(towns=towns,houses=homes,warnings=notes)
