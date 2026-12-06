"""One-time local signer enrollment. Private files MUST stay outside this repo."""
import argparse,datetime,json,secrets
from pathlib import Path
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import rsa,ec
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID
p=argparse.ArgumentParser();p.add_argument('--private-dir',required=True);a=p.parse_args()
repo=Path(__file__).resolve().parents[1];private=Path(a.private_dir).resolve()
if private==repo or repo in private.parents:raise SystemExit('Private signer must be outside Git checkout')
if any(private.glob('*')):raise SystemExit('Existing signing directory: do not rotate or overwrite keys')
private.mkdir(parents=True,exist_ok=True)
key=rsa.generate_private_key(public_exponent=65537,key_size=2048)
subject=x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,'BBTK permanent native release')])
now=datetime.datetime.now(datetime.timezone.utc)
cert=x509.CertificateBuilder().subject_name(subject).issuer_name(subject).public_key(key.public_key()).serial_number(x509.random_serial_number()).not_valid_before(now-datetime.timedelta(days=1)).not_valid_after(now+datetime.timedelta(days=365*30)).sign(key,hashes.SHA256())
password=secrets.token_urlsafe(36);alias='bbtk-native'
(private/'bbtk-native.p12').write_bytes(pkcs12.serialize_key_and_certificates(alias.encode(),key,cert,None,serialization.BestAvailableEncryption(password.encode())))
(private/'android-secrets.json').write_text(json.dumps({'storePassword':password,'keyPassword':password,'alias':alias}),encoding='utf-8')
update=ec.generate_private_key(ec.SECP256R1())
(private/'update-p256.pem').write_bytes(update.private_bytes(serialization.Encoding.PEM,serialization.PrivateFormat.PKCS8,serialization.NoEncryption()))
import base64
config={'schema':1,'product':'BBTK-NATIVE','channel':'candidate','build':1,'version':'0.1.35','origin':'https://bbtk-web.pages.dev','feed':'https://raw.githubusercontent.com/ronvotri/BBTK/native-updates/candidate.json','publicKeySpki':base64.b64encode(update.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)).decode(),'androidApplicationId':'com.ronvotri.bbtk','androidCertificateSha256':cert.fingerprint(hashes.SHA256()).hex()}
(repo/'native/channel.json').write_text(json.dumps(config,indent=2)+'\n',encoding='utf-8')
for f in private.iterdir():f.chmod(0o600)
print('Permanent BBTK identities created; public certificate SHA256='+config['androidCertificateSha256'])
