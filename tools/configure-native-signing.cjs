'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),cfg=require('../native/channel.json');
for(const k of ['BBTK_ANDROID_KEYSTORE_BASE64','BBTK_ANDROID_STORE_PASSWORD','BBTK_ANDROID_KEY_ALIAS','BBTK_ANDROID_KEY_PASSWORD'])if(!process.env[k])throw Error('Missing permanent signer secret: '+k);
const directory=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP||os.tmpdir(),'bbtk-signer-')),file=path.join(directory,'native.p12');fs.writeFileSync(file,Buffer.from(process.env.BBTK_ANDROID_KEYSTORE_BASE64,'base64'),{mode:0o600});
const pem=cp.execFileSync('keytool',['-exportcert','-rfc','-keystore',file,'-storetype','PKCS12','-storepass:env','BBTK_ANDROID_STORE_PASSWORD','-alias',process.env.BBTK_ANDROID_KEY_ALIAS],{encoding:'utf8'});
if(new crypto.X509Certificate(pem).fingerprint256.replace(/:/g,'').toLowerCase()!==cfg.androidCertificateSha256)throw Error('Permanent BBTK signer mismatch');
if(!process.env.GITHUB_ENV)throw Error('CI environment required');fs.appendFileSync(process.env.GITHUB_ENV,'BBTK_NATIVE_KEYSTORE_FILE='+file+'\n');console.log('Permanent BBTK APK signer verified');
