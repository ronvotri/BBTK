"""Map-authored actors: exact source identity plus explicit spawn parameters.

Source definitions are validated separately; this policy never grants a new
species, conversation or script just because an XML file exists.
"""
import hashlib
import json
from .inventory import canonical
from .reconcile import monster_signature
from .source_variants import level_name


def actor_signature(value, monster=True):
    value = dict(value)
    attrs = dict(value['attributes'])
    for field in ('x', 'y', 'z', 'owner', 'radius', 'respawn'):
        value.pop(field, None)
    for field in ('x', 'y', 'z', 'spawntime'):
        attrs.pop(field, None)
    attrs['name'] = level_name(attrs['name'])[0] if monster else attrs['name'].casefold()
    value['attributes'] = attrs
    return canonical(value)


def check_authored(previous, current):
    templates = {'monster': set(), 'npc': set()}
    for kind in templates:
        for payload, digest in previous.execute('SELECT payload,digest FROM objects WHERE kind=?', (kind,)):
            if hashlib.sha256(payload.encode()).hexdigest() != digest:
                raise ValueError('Inventory payload checksum mismatch')
            templates[kind].add(actor_signature(json.loads(payload), kind == 'monster'))
    for kind, payload, digest in current.execute("SELECT kind,payload,digest FROM objects WHERE kind IN ('monster','npc','spawn')"):
        if hashlib.sha256(payload.encode()).hexdigest() != digest:
            raise ValueError('Inventory payload checksum mismatch')
        value = json.loads(payload)
        if kind == 'spawn':
            attrs = value['attributes']
            if (set(value) != {'tag','attributes'} or set(attrs) != {'centerx','centery','centerz','radius'}
                    or not 0 <= int(attrs['radius']) <= 65535
                    or not all(0 <= int(attrs[k]) <= high for k, high in [('centerx',65535),('centery',65535),('centerz',15)])):
                raise ValueError('Unsupported authored spawn attributes')
        else:
            monster_signature(value, check_bounds=True)
            if not 0 <= value['respawn'] <= 2147483:
                raise ValueError('Respawn seconds outside supported runtime range')
            known = actor_signature(value, kind == 'monster') in templates[kind]
            simple_monster = (kind == 'monster' and set(value['attributes']) <= {'name','x','y','z','spawntime'}
                              and not value.get('children') and not value.get('text') and not value.get('tail'))
            if not known and not simple_monster:
                raise ValueError('New species/NPC metadata needs a reviewed gameplay adapter: ' + value['attributes']['name'])


def runtime_signature(actor, monster=True):
    value = {k:v for k,v in actor.items() if k not in ('x','y','z','id')}
    if monster:
        value['sourceName'] = level_name(value['sourceName'])[0]
    return canonical(value)
