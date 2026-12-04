from pathlib import Path
import importlib.util,struct
spec=importlib.util.spec_from_file_location('chests',Path(__file__).resolve().parents[1]/'tools/export-map-chests.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
u16=lambda n:struct.pack('<H',n)
prefix=b'\x06'+u16(1740)
def read(t):return m.attrs(prefix+t)[0]
assert read(b'\x0f\xfe\x05'+u16(55001))=={'count':254,'uid':55001}
text=b'not an attribute: \x05'+u16(55003)
assert read(b'\x06'+u16(len(text))+text+b'\x05'+u16(50013))['uid']==50013
assert read(b'\x0a'+u16(0x0102)+b'\x0e\x03\x16'+u16(500))=={'depot':258,'houseDoor':3,'charges':500}
for bad in [b'\x63',b'\x05\x01',b'\x06\x10\x00text',b'\x05'+u16(1)+b'\x05'+u16(2)]:
 try:read(bad)
 except (ValueError,AssertionError,IndexError,struct.error):pass
 else:raise AssertionError('Malformed/unknown attribute was accepted')
print('PASS OTBM count/depot/charge widths, embedded fake UID text, unknown/truncated/duplicate attributes reject')
