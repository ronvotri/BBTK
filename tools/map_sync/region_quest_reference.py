"""Read-only Quest Reference Manager: map evidence, registrations, conflicts.

No scripts are executed or copied into BBTK. Numeric matches and lexical
storage hints are NOT evidence of a complete quest or handler compatibility.
"""
from collections import Counter, defaultdict
from pathlib import Path, PurePosixPath
import hashlib
import re
import xml.etree.ElementTree as ET

from .otbm import records
from .region_catalog import digest, profile, sha_file
from .region_package import compact
from .region_paste_plan import plan_paste, snapshot, move
from .smart_region import int_attr
from .terrain_world import QUEST_UIDS

MAX_ROWS=4096
MAX_BYTES=12*1024*1024
MAX_XML=8*1024*1024
MAX_SCRIPT=1024*1024
SAMPLE=32
# Legacy explicit and range selectors. Never expand an arbitrary interval
# into thousands of entries. AID is repeatable; UID is unique.
SELECTORS={'UID':('uniqueid','fromuid','touid'),
           'AID':('actionid','fromaid','toaid'),
           'SID':('itemid','fromid','toid')}
STORAGE_CALL=re.compile(r'\b(?:getPlayerStorageValue|doPlayerSetStorageValue)\s*\(\s*[A-Za-z_][A-Za-z_0-9]*\s*,\s*(\d{1,10})\s*[,)]')


def bounded_read(root,relative,maximum):
    """Only explicit allowlisted caller paths, within the chosen local root."""
    rel=PurePosixPath(relative)
    if rel.is_absolute() or '..' in rel.parts or '\\' in relative or ':' in relative:
        raise ValueError('Unsafe reference path')
    path=root.joinpath(*rel.parts)
    if not path.exists():
        return None
    resolved=path.resolve(strict=True)
    if resolved!=path or not resolved.is_relative_to(root) or not resolved.is_file():
        raise ValueError('Reference file escapes source root or uses a link')
    with resolved.open('rb') as stream:
        raw=stream.read(maximum+1)
    if len(raw)>maximum:
        raise ValueError('Reference file exceeds read budget: '+relative)
    return raw


def parse_xml(raw,label):
    if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
        raise ValueError('DTD/entity declarations are not supported: '+label)
    try:
        return ET.fromstring(raw)
    except ET.ParseError as exc:
        raise ValueError('Malformed reference XML: '+label) from exc


def parse_id(value,maximum=65535):
    if not isinstance(value,str) or not re.fullmatch(r'[0-9]{1,10}',value):
        raise ValueError('Invalid numeric reference')
    result=int(value)
    if not 1<=result<=maximum:
        raise ValueError('Numeric reference outside supported range')
    return result


def ranges(attrs,kind):
    key,lo,hi=SELECTORS[kind]
    found=[]
    if key in attrs:
        for value in re.split(r'[;,]',attrs[key]):
            n=parse_id(value.strip())
            found.append((n,n))
    if lo in attrs or hi in attrs:
        a,b=parse_id(attrs.get(lo)),parse_id(attrs.get(hi))
        if a>b:
            raise ValueError('Reversed action registration range')
        found.append((a,b))
    return sorted(set(found))


class Registry:
    def __init__(self,root):
        self.root=Path(root).resolve(strict=True) if root is not None else None
        if self.root is not None and not self.root.is_dir():
            raise ValueError('Reference root must be an existing directory')
        self.files={}
        self.missing=set()
        self.rows=[]
        self.missions=[]
        self.unsupported=0
        self.script_cache={}
        self.actions_present=False
        self.quests_present=False
        if self.root is None:
            return
        raw=self.read('data/actions/actions.xml',MAX_XML)
        if raw is not None:
            doc=parse_xml(raw,'actions.xml')
            if doc.tag!='actions':
                raise ValueError('Unsupported actions XML root')
            self.actions_present=True
            if len(doc)>MAX_ROWS:
                raise ValueError('Action registration budget exceeded')
            for i,row in enumerate(doc):
                if row.tag!='action' or len(row):
                    self.unsupported+=1
                    continue
                try:
                    selectors={k:ranges(row.attrib,k) for k in SELECTORS}
                except ValueError:
                    self.unsupported+=1
                    continue
                if not any(selectors.values()):
                    self.unsupported+=1
                    continue
                # Preserve only recognized selector/handler fields. A mixed
                # selector row is evidence, not a resolution of engine precedence.
                script=row.get('script')
                if not script and row.get('event','').lower()=='script':
                    script=row.get('value')
                self.rows.append({'ordinal':i,'selectors':selectors,'script':script,
                    'handlerKind':'SCRIPT' if script else 'UNRESOLVED_HANDLER'})
        raw=self.read('data/XML/quests.xml',MAX_XML)
        if raw is not None:
            doc=parse_xml(raw,'quests.xml')
            if doc.tag!='quests':
                raise ValueError('Unsupported quests XML root')
            self.quests_present=True
            for group in doc:
                if group.tag!='quest':
                    continue
                for mission in group:
                    if mission.tag!='mission':
                        continue
                    try:
                        storage=parse_id(mission.get('storageid'),2**31-1)
                    except ValueError:
                        continue
                    if len(self.missions)>=MAX_ROWS:
                        raise ValueError('Quest mission reference budget exceeded')
                    states=[]
                    for state in mission:
                        if state.tag=='missionstate':
                            states.append({'id':state.get('id'),'description':state.get('description','')})
                    self.missions.append({'group':group.get('name',''),'mission':mission.get('name',''),
                         'storageId':storage,'startValue':mission.get('startvalue'),
                         'endValue':mission.get('endvalue'),'states':states})

    def read(self,relative,maximum):
        raw=bounded_read(self.root,relative,maximum)
        if raw is None:
            if relative in self.files:
                raise ValueError('Reference file disappeared during read')
            self.missing.add(relative)
            return None
        if relative in self.missing:
            raise ValueError('Reference file appeared during read')
        h=hashlib.sha256(raw).hexdigest()
        previous=self.files.get(relative)
        evidence={'sha256':h,'bytes':len(raw)}
        if previous is not None and previous!=evidence:
            raise ValueError('Reference file changed during read')
        self.files[relative]=evidence
        return raw

    def script(self,value):
        if not value:
            return {'status':'NO_SCRIPT_REFERENCE','storageHints':[]}
        if value in self.script_cache:
            return self.script_cache[value]
        # Strictly accept relative Lua files under data/actions/scripts.
        # Never reveal or follow arbitrary strings/paths from untrusted XML.
        name=value.replace('\\','/')
        rel=PurePosixPath(name)
        if (not re.fullmatch(r'[\w .()/\-]+\.lua',name,re.IGNORECASE)
                or rel.is_absolute() or '..' in rel.parts or '.' in rel.parts):
            return {'status':'UNSUPPORTED_SCRIPT_PATH','storageHints':[]}
        relative='data/actions/scripts/'+rel.as_posix()
        raw=self.read(relative,MAX_SCRIPT)
        if raw is None:
            result={'status':'MISSING_SCRIPT','path':relative,'storageHints':[]}
        else:
            # Latin1 is a lossless byte-to-character view for ASCII call
            # tokens. Comments/strings/dynamic calls can fool lexical hints:
            # do not infer actual prerequisites, rewards or storage writes.
            hints=sorted({int(n) for n in STORAGE_CALL.findall(raw.decode('latin1'))
                          if 0<int(n)<=2**31-1})
            result={'status':'SCRIPT_HASHED_REFERENCE_ONLY','path':relative,
                    **self.files[relative],'storageHints':hints[:MAX_ROWS],
                    'storageHintsTruncated':len(hints)>MAX_ROWS}
        self.script_cache[value]=result
        return result

    def matches(self,ids,*,scripts):
        results=[]
        count=0
        hints=set()
        for row in self.rows:
            matched=[kind for kind,number in ids.items() if number and
                     any(lo<=number<=hi for lo,hi in row['selectors'][kind])]
            if not matched:
                continue
            count+=1
            if len(results)>=SAMPLE:
                continue
            evidence=self.script(row['script']) if scripts else {'status':row['handlerKind']}
            hints.update(evidence.get('storageHints',[]))
            results.append({'ordinal':row['ordinal'],'matchedBy':matched,
                           'selectorRanges':{k:[list(r) for r in row['selectors'][k]] for k in SELECTORS},
                           'handler':evidence})
        return {'count':count,'samples':results,'truncated':count>len(results),
                'storageHints':sorted(hints)}

    def evidence(self):
        return {'rootProvided':self.root is not None,'actionsAvailable':self.actions_present,
                'questsAvailable':self.quests_present,'unsupportedActionRows':self.unsupported,
                'files':dict(sorted(self.files.items())),'missingFiles':sorted(self.missing),
                'scope':'Only declared action registry, quest journal and matched script hashes; not mods or complete runtime registration.'}

    def verify(self):
        if self.root is None:
            return
        for name,expected in list(self.files.items()):
            raw=bounded_read(self.root,name,MAX_SCRIPT if name.endswith('.lua') else MAX_XML)
            if raw is None or hashlib.sha256(raw).hexdigest()!=expected['sha256']:
                raise ValueError('Reference source changed during planning')
        for name in self.missing:
            if self.root.joinpath(*PurePosixPath(name).parts).exists():
                raise ValueError('Reference source changed during planning')


def map_refs(path,wanted):
    result={k:defaultdict(lambda:{'count':0,'samples':[]}) for k in ('UID','AID')}
    opaque=0
    def visit(item,pos,slot):
        nonlocal opaque
        if not isinstance(item,list) or len(item)!=4 or item[0]!='item':
            opaque+=1
            return
        for kind,tag in [('UID','5'),('AID','4')]:
            n=int_attr(item[2],tag)
            if n and n in wanted[kind]:
                entry=result[kind][n]
                entry['count']+=1
                if len(entry['samples'])<SAMPLE:
                    entry['samples'].append({'position':list(pos),'slot':slot,'serverId':item[1]})
        for i,child in enumerate(item[3]):
            visit(child,pos,slot+[i])
    for kind,key,value in records(path):
        if kind!='tile':
            continue
        if value[0]!='tile':
            opaque+=1
            continue
        pos=tuple(map(int,key.split(',')))
        for i,item in enumerate(value[3]):
            visit(item,pos,[i])
    return result,opaque


def locate(refs,kind,value):
    row=refs[kind].get(value,{'count':0,'samples':[]})
    return {**row,'truncated':row['count']>len(row['samples'])}


def quest_reference(package,source_map,source_profile,target_map,target_profile,anchor,
                    *,source_root=None,target_root=None):
    paste=plan_paste(package,source_map,source_profile,target_map,target_profile,anchor)
    pending=package['payload']['pendingMetadata']['quests']
    if len(pending)>MAX_ROWS:
        raise ValueError('Too many quest references; select a smaller region')
    wanted={'UID':{r['uid'] for r in pending if r['uid']},
            'AID':{r['aid'] for r in pending if r['aid']}}
    src_refs,src_opaque=map_refs(source_map,wanted)
    dst_refs,dst_opaque=map_refs(target_map,wanted)
    src,dst=Registry(source_root),Registry(target_root)
    result=[]
    for r in pending:
        ids={'UID':r['uid'],'AID':r['aid'],'SID':r['serverId']}
        source_matches=src.matches(ids,scripts=True)
        # Never assume the source SID will be the destination SID; target
        # SID actions are checked later against the actually mapped item.
        target_matches=dst.matches({'UID':ids['UID'],'AID':ids['AID'],'SID':0},scripts=False)
        collisions={k:locate(dst_refs,k,ids[k]) for k in ('UID','AID')}
        source_occ={k:locate(src_refs,k,ids[k]) for k in ('UID','AID')}
        hints=set(source_matches['storageHints'])
        numeric={ids['UID'],ids['AID']}-{0}
        mission_rows=[]
        mission_count=0
        for mission in src.missions:
            st=mission['storageId']
            if st not in hints and st not in numeric:
                continue
            mission_count+=1
            if len(mission_rows)<SAMPLE:
                mission_rows.append({**mission,'association':'LEXICAL_SCRIPT_HINT' if st in hints else 'NUMERIC_MATCH_ONLY'})
        blockers=['MANUAL_GAMEPLAY_REVIEW_REQUIRED']
        if ids['UID'] and ids['UID'] in QUEST_UIDS:
            blockers.append('BBTK_EXISTING_ONE_TIME_UID')
        if source_occ['UID']['count']>1:
            blockers.append('DUPLICATE_SOURCE_UID')
        if collisions['UID']['count']:
            blockers.append('TARGET_UID_OCCUPIED')
        if collisions['AID']['count']:
            blockers.append('TARGET_AID_REUSE_REVIEW')
        if target_matches['count']:
            blockers.append('TARGET_ACTION_REGISTRATION_REVIEW')
        if not src.actions_present:
            blockers.append('SOURCE_REGISTRY_UNAVAILABLE')
        elif not source_matches['count']:
            blockers.append('SOURCE_ACTION_NOT_FOUND')
        if source_matches['count']>1:
            blockers.append('MULTIPLE_SOURCE_ACTIONS_REVIEW')
        if not dst.actions_present or dst.unsupported or dst_opaque:
            blockers.append('TARGET_RESERVATIONS_INCOMPLETE')
        if src.unsupported or src_opaque:
            blockers.append('SOURCE_REFERENCE_INCOMPLETE')
        result.append({'referenceId':'qref-'+digest([paste['source']['map']['sha256'],
                         r['position'],r['slot'],ids])[:24],
                       'sourcePosition':list(r['position']),
                       'candidatePosition':list(move(r['position'],paste['placement']['delta'])),
                       'slot':r['slot'],'sourceServerId':ids['SID'],'sourceAid':ids['AID'],'sourceUid':ids['UID'],
                       'sourceOccurrences':source_occ,'targetCollisions':collisions,
                       'sourceActions':source_matches,'targetActions':target_matches,
                       'questJournal':{'count':mission_count,'samples':mission_rows,
                                       'truncated':mission_count>len(mission_rows)},
                       'conditions':None,'rewards':None,'activation':'NONE',
                       'status':'REFERENCE_ONLY','blockers':blockers})
    src.verify()
    dst.verify()
    if snapshot(source_map)[0]!={'map':paste['source']['map'],'sidecars':paste['source']['sidecars']} or snapshot(target_map)[0]!={'map':paste['target']['map'],'sidecars':paste['target']['sidecars']}:
        raise ValueError('Map changed during quest reference planning')
    for config,expected in [(source_profile,paste['source']['sourceProfile']),
                            (target_profile,paste['target']['profile'])]:
        files=profile(config)
        if any(sha_file(path)!=expected['files'][k]['sha256'] for k,path in files.items()):
            raise ValueError('Catalogue changed during quest reference planning')
    summary=Counter(code for row in result for code in row['blockers'])
    report={'schema':1,'phase':'quest-reference-library','readyToImport':False,
            'packageSha256':package['sha256'],'pastePlanSha256':paste['planSha256'],
            'source':paste['source'],'target':paste['target'],'anchor':list(anchor),
            'sourceRegistry':src.evidence(),'targetRegistry':dst.evidence(),
            'references':result,'counts':{'references':len(result),'sourceOpaqueObjects':src_opaque,
                                         'targetOpaqueObjects':dst_opaque,'blockers':dict(sorted(summary.items()))},
            'limits':['All IDs are source evidence. No UID/AID assigned to the live map.',
                      'Target AID can be shared; numeric reuse requires handler review.',
                      'Target registry is optional and not a complete runtime/mod reservation inventory.',
                      'Script hashes and lexical storage hints are not conditions, rewards or executable adapters.',
                      'Mission descriptions are source journal evidence; numeric matches do not prove linkage.',
                      'No source scripts copied, no source/target files written.']}
    report['referenceSha256']=digest(report)
    if len(compact(report).encode('ascii'))>MAX_BYTES:
        raise ValueError('Quest reference library exceeds 12 MiB; select a smaller region')
    return report
