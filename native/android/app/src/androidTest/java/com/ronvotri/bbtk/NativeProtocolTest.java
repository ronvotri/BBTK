package com.ronvotri.bbtk;
import android.test.ActivityInstrumentationTestCase2;import org.json.*;import java.io.*;import java.nio.charset.StandardCharsets;import java.lang.reflect.*;import android.content.pm.PackageInfo;import android.content.pm.PackageManager;import android.content.pm.Signature;import android.os.Build;import java.nio.file.Files;import java.nio.file.StandardCopyOption;
@SuppressWarnings("deprecation") public class NativeProtocolTest extends ActivityInstrumentationTestCase2<MainActivity>{
 public NativeProtocolTest(){super(MainActivity.class);}
 public void testSignedMetadataAndInstalledApkIdentity()throws Exception {ByteArrayOutputStream out=new ByteArrayOutputStream();try(InputStream in=getInstrumentation().getContext().getAssets().open("update-vectors.json")){byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1)out.write(b,0,n);}JSONObject data=new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8));JSONArray vectors=data.getJSONArray("vectors");for(int i=0;i<vectors.length();i++){JSONObject v=vectors.getJSONObject(i);boolean accepted;try{NativeUpdater.verifyEnvelope(v.getJSONObject("envelope"),data.getJSONObject("config"));accepted=true;}catch(Exception expected){accepted=false;}assertEquals("Signed metadata vector "+i,v.getBoolean("valid"),accepted);}
  MainActivity a=getActivity();Field f=MainActivity.class.getDeclaredField("updater");f.setAccessible(true);NativeUpdater updater=(NativeUpdater)f.get(a);Method validate=NativeUpdater.class.getDeclaredMethod("validateApk",File.class,JSONObject.class);validate.setAccessible(true);JSONObject m=data.getJSONObject("manifest");try(InputStream in=a.getAssets().open("native-config.json")){ByteArrayOutputStream c=new ByteArrayOutputStream();byte[] chunk=new byte[4096];int n;while((n=in.read(chunk))!=-1)c.write(chunk,0,n);JSONObject cfg=new JSONObject(new String(c.toByteArray(),StandardCharsets.UTF_8));assertEquals(cfg.getInt("schema"),m.getInt("schema"));if(cfg.getInt("schema")==2){assertEquals(2,m.getJSONObject("packages").length());assertTrue(m.getJSONObject("packages").has("windowsFast"));assertTrue(cfg.getString("feed").endsWith("/candidate-pc.json"));}}File installed=new File(a.getApplicationInfo().sourceDir);validate.invoke(updater,installed,m);
  // Test the downloaded-file path, not just /data/app/base.apk.
  File staged=new File(a.getCacheDir(),"protocol-download.part.apk");
  try {
   Files.copy(installed.toPath(),staged.toPath(),StandardCopyOption.REPLACE_EXISTING);
   validate.invoke(updater,staged,m);
   PackageManager pm=a.getPackageManager();int flags=PackageManager.GET_SIGNATURES;if(Build.VERSION.SDK_INT>=28)flags|=PackageManager.GET_SIGNING_CERTIFICATES;
   PackageInfo actual=pm.getPackageArchiveInfo(staged.getAbsolutePath(),flags);assertNotNull(actual);
   Signature[] signers=NativeUpdater.archiveSignatures(actual);assertNotNull(signers);assertEquals(1,signers.length);
   String pin=data.getJSONObject("config").getString("androidCertificateSha256");
   NativeUpdater.verifyArchiveCertificate(actual,pin);
   PackageInfo legacyOnly=new PackageInfo();legacyOnly.signatures=signers;
   // Simulate the OEM archive response: signingInfo == null on API 28+.
   if(Build.VERSION.SDK_INT>=28)assertNull(legacyOnly.signingInfo);
   NativeUpdater.verifyArchiveCertificate(legacyOnly,pin);
   assertCertificateRejected(null,pin);
   assertCertificateRejected(new PackageInfo(),pin);
   legacyOnly.signatures=new Signature[0];assertCertificateRejected(legacyOnly,pin);
   legacyOnly.signatures=new Signature[]{null};assertCertificateRejected(legacyOnly,pin);
   legacyOnly.signatures=new Signature[]{new Signature(new byte[]{1,2,3})};assertCertificateRejected(legacyOnly,pin);
   legacyOnly.signatures=new Signature[]{signers[0],signers[0]};assertCertificateRejected(legacyOnly,pin);
   legacyOnly.signatures=signers;assertCertificateRejected(legacyOnly,new String(new char[64]).replace((char)0,'0'));
  }finally{Files.deleteIfExists(staged.toPath());}
  m.getJSONObject("packages").getJSONObject("android").put("sha256",new String(new char[64]).replace((char)0,'0'));try{validate.invoke(updater,installed,m);fail("Corrupt checksum accepted");}catch(InvocationTargetException expected){assertNotNull(expected.getCause());}
 }
 private static void assertCertificateRejected(PackageInfo info,String pin)throws Exception {
  try{NativeUpdater.verifyArchiveCertificate(info,pin);fail("Invalid archive signer accepted");}catch(IOException expected){assertEquals("APK signing certificate refused",expected.getMessage());}
 }
}
