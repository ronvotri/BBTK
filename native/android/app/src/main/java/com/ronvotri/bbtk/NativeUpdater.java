package com.ronvotri.bbtk;

import android.app.Activity;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Base64;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.*;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.*;
import java.util.concurrent.*;

/** Only signed whole APK candidates; no dynamic Web code or silent installer. */
final class NativeUpdater {
 private final Activity activity;private final JSONObject config;private final File folder;private final SharedPreferences prefs;
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private JSONObject latest,envelope;private File ready;private long highest;private String accepted="";private boolean auto=true;
 private volatile String status="{}";private String phase="idle",error="";private long bytes=0;
 NativeUpdater(Activity a)throws Exception {activity=a;folder=new File(a.getFilesDir(),"native-updates");if(!folder.isDirectory()&&!folder.mkdirs())throw new IOException("No update storage");config=new JSONObject(new String(read(a.getAssets().open("native-config.json"),100000),StandardCharsets.UTF_8));prefs=a.getSharedPreferences("native-updates",0);highest=config.getLong("build");try{highest=Math.max(highest,prefs.getLong("highest",highest));auto=prefs.getBoolean("auto",true);accepted=config.optInt("schema",1)==2&&prefs.getInt("schema",1)==1?"":prefs.getString("accepted","");if(!accepted.matches("[a-f0-9]{64}|"))accepted="";}catch(ClassCastException ignored){}
  phase=enabled()?"idle":"disabled";publish();worker.execute(()->{try{File f=new File(folder,"pending.json");JSONObject e=new JSONObject(new String(read(new FileInputStream(f),100000),StandardCharsets.UTF_8)),m=verify(e);File apk=new File(folder,"ready.apk");if(m.getLong("build")>=highest&&m.getLong("build")>config.getLong("build")&&(accepted.isEmpty()||m.getLong("build")>highest||identity(e).equals(accepted))){validateApk(apk,m);latest=m;envelope=e;ready=apk;highest=m.getLong("build");accepted=identity(e);phase=enabled()?"ready":"disabled";}}catch(Exception ignored){}publish();});
 }
 private boolean enabled(){return config.optBoolean("updatesEnabled",false);}
 String status(){return status;}
 private void publish(){try{JSONObject s=new JSONObject();s.put("phase",phase);s.put("error",error);s.put("build",config.getLong("build"));s.put("enabled",enabled());s.put("auto",auto);s.put("ready",ready!=null);s.put("bytes",bytes);s.put("latestBuild",latest==null?JSONObject.NULL:latest.getLong("build"));s.put("total",latest==null?0:latest.getJSONObject("packages").getJSONObject("android").getLong("bytes"));status=s.toString();}catch(Exception ignored){}}
 void command(String command,String argument){worker.execute(()->{try{
  error="";if(!enabled()){phase="disabled";return;}
  if(command.equals("auto")){Object value=new JSONTokener(argument).nextValue();if(!(value instanceof Boolean))throw new IOException("Invalid preference");auto=(Boolean)value;persist();}
  else if(command.equals("check")){check();if(auto&&phase.equals("available"))download();}
  else if(command.equals("download"))download();else if(command.equals("apply"))install();else throw new IOException("Unknown update command");
 }catch(Exception e){error=e.getMessage()==null?"Update failed":e.getMessage();phase=ready!=null?"ready":"error";}finally{publish();}});}
 private void persist()throws IOException {if(!prefs.edit().putInt("schema",config.optInt("schema",1)).putLong("highest",highest).putBoolean("auto",auto).putString("accepted",accepted).commit())throw new IOException("Cannot save update state");}
 private void check()throws Exception {phase="checking";publish();JSONObject e=new JSONObject(new String(read(open(config.getString("feed")+"?at="+System.currentTimeMillis()),100000),StandardCharsets.UTF_8)),m=verify(e);long build=m.getLong("build");String id=identity(e);if(build<highest||(build==highest&&!accepted.isEmpty()&&!id.equals(accepted)))throw new IOException("Stale or conflicting update refused");
  highest=build;accepted=id;persist();if(latest==null||latest.getLong("build")!=build||!id.equals(identity(envelope))){ready=null;Files.deleteIfExists(new File(folder,"pending.json").toPath());Files.deleteIfExists(new File(folder,"ready.apk").toPath());}latest=m;envelope=e;phase=build<=config.getLong("build")?"current":ready!=null?"ready":"available";
 }
 private void download()throws Exception {if(latest==null||ready!=null||latest.getLong("build")<=config.getLong("build"))return;phase="downloading";bytes=0;publish();long deadline=System.currentTimeMillis()+600000;JSONObject p=latest.getJSONObject("packages").getJSONObject("android");File tmp=new File(folder,"download.part.apk");try{
  try(InputStream in=open(p.getString("url"));FileOutputStream out=new FileOutputStream(tmp)){byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1){if(Thread.currentThread().isInterrupted()||System.currentTimeMillis()>deadline)throw new IOException("Download interrupted");bytes+=n;if(bytes>p.getLong("bytes"))throw new IOException("Update size exceeded");out.write(b,0,n);publish();}out.getFD().sync();}
  validateApk(tmp,latest);File dest=new File(folder,"ready.apk");Files.move(tmp.toPath(),dest.toPath(),StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);atomic(new File(folder,"pending.json"),envelope.toString());ready=dest;phase="ready";
 }finally{Files.deleteIfExists(tmp.toPath());}}
 private void install()throws Exception {if(ready==null||latest==null||latest.getLong("build")<highest)throw new IOException("No verified package");verify(envelope);validateApk(ready,latest);
  activity.runOnUiThread(()->{try{if(!activity.getPackageManager().canRequestPackageInstalls()){error="Cho phép cài ứng dụng từ BBTK, rồi chọn cài lại.";publish();activity.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+activity.getPackageName())));return;}
   Uri uri=Uri.parse("content://"+activity.getPackageName()+".updates/update.apk");Intent intent=new Intent(Intent.ACTION_VIEW).setDataAndType(uri,"application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);activity.startActivity(intent);
  }catch(Exception e){error="Không mở được trình cài đặt. Bản đang dùng được giữ nguyên.";publish();}});
 }
 private JSONObject verify(JSONObject e)throws Exception{JSONObject m=verifyEnvelope(e,config);if(m.getInt("schema")!=config.getInt("schema"))throw new IOException("Update feed schema mismatch");return m;}
 static JSONObject verifyEnvelope(JSONObject e,JSONObject config)throws Exception {String body=e.getString("body"),sig=e.getString("signature");if(body.length()>64000||sig.length()>256)throw new IOException("Feed bounds refused");byte[] payload=Base64.decode(body,Base64.DEFAULT);Signature verifier=Signature.getInstance("SHA256withECDSA");verifier.initVerify(KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(Base64.decode(config.getString("publicKeySpki"),Base64.DEFAULT))));verifier.update(payload);if(!verifier.verify(Base64.decode(sig,Base64.DEFAULT)))throw new IOException("Update signature refused");
  JSONObject m=new JSONObject(new String(payload,StandardCharsets.UTF_8));if(!(m.opt("schema") instanceof Number)||(m.getDouble("schema")!=1&&m.getDouble("schema")!=2)||!(m.opt("build") instanceof Number)||m.getDouble("build")!=m.getLong("build")||!config.getString("product").equals(m.getString("product"))||!config.getString("channel").equals(m.getString("channel"))||m.getLong("build")<1||m.getLong("build")>2100000000L||!m.getString("commit").matches("[a-f0-9]{40}")||!m.getString("version").matches("[0-9]+\\.[0-9]+\\.[0-9]+"))throw new IOException("Update identity refused");
  boolean single=m.getInt("schema")==2;
  JSONObject packages=m.getJSONObject("packages");if(single&&(packages.length()!=2||!packages.has("windowsFast")||!packages.has("android")))throw new IOException("Single PC package identity refused");
  for(String kind:single?new String[]{"android","windowsFast"}:new String[]{"windows","android"}){JSONObject p=m.getJSONObject("packages").getJSONObject(kind);long size=p.getLong("bytes");URI uri=new URI(p.getString("url"));boolean zip=kind.equals("windowsFast");String prefix=kind.equals("android")?"RGCube":"PC",ext=zip?"zip":kind.equals("windows")?"exe":"apk";if(zip&&!"fast-start-v1".equals(p.getString("format")))throw new IOException("PC ZIP format refused");String expected="/ronvotri/BBTK/releases/download/v0.1.35/BBTK-"+prefix+"-b"+m.getLong("build")+"-"+m.getString("commit").substring(0,12)+"."+ext;
   if(!(p.opt("bytes") instanceof Number)||p.getDouble("bytes")!=size||size<1||size>500000000||!p.getString("sha256").matches("[a-f0-9]{64}")||!"https".equals(uri.getScheme())||!"github.com".equals(uri.getHost())||uri.getPort()!=-1||uri.getUserInfo()!=null||uri.getQuery()!=null||uri.getFragment()!=null||!expected.equals(uri.getRawPath()))throw new IOException("Delivery identity refused");}
  JSONObject apk=m.getJSONObject("packages").getJSONObject("android");if(!config.getString("androidApplicationId").equals(apk.getString("appId"))||!config.getString("androidCertificateSha256").equals(apk.getString("certificate")))throw new IOException("APK identity refused");return m;
 }
 @SuppressWarnings("deprecation") private void validateApk(File file,JSONObject manifest)throws Exception {JSONObject p=manifest.getJSONObject("packages").getJSONObject("android");if(!file.isFile()||file.length()!=p.getLong("bytes")||!digest(file).equals(p.getString("sha256")))throw new IOException("APK checksum refused");PackageManager pm=activity.getPackageManager();int flags=PackageManager.GET_SIGNATURES;if(Build.VERSION.SDK_INT>=28)flags|=PackageManager.GET_SIGNING_CERTIFICATES;PackageInfo info=pm.getPackageArchiveInfo(file.getAbsolutePath(),flags);if(info==null||!config.getString("androidApplicationId").equals(info.packageName)||!manifest.getString("version").equals(info.versionName)||(Build.VERSION.SDK_INT>=28?info.getLongVersionCode():info.versionCode)!=manifest.getLong("build"))throw new IOException("APK package/version refused");verifyArchiveCertificate(info,config.getString("androidCertificateSha256"));}
 // Android 13 archive parser can omit signingInfo unless both flags are requested
 // (Android issue 243324820). Only use the legacy array if modern metadata is absent.
 // A populated modern result that fails the pin is never rescued by a legacy signer.
 @SuppressWarnings("deprecation") static android.content.pm.Signature[] archiveSignatures(PackageInfo info){
  if(info==null)return null;
  if(Build.VERSION.SDK_INT>=28&&info.signingInfo!=null)return info.signingInfo.getApkContentsSigners();
  return info.signatures;
 }
 static void verifyArchiveCertificate(PackageInfo info,String expected)throws Exception {
  android.content.pm.Signature[] signatures=archiveSignatures(info);
  if(signatures==null||signatures.length!=1||signatures[0]==null||!hex(MessageDigest.getInstance("SHA-256").digest(signatures[0].toByteArray())).equals(expected))throw new IOException("APK signing certificate refused");
 }
 private static InputStream open(String address)throws Exception {for(int n=0;n<6;n++){URL u=new URL(address);if(!"https".equals(u.getProtocol())||u.getUserInfo()!=null||(u.getPort()!=-1&&u.getPort()!=443)||!Arrays.asList("github.com","raw.githubusercontent.com","release-assets.githubusercontent.com","objects.githubusercontent.com").contains(u.getHost()))throw new IOException("Update redirect refused");HttpURLConnection c=(HttpURLConnection)u.openConnection();c.setInstanceFollowRedirects(false);c.setConnectTimeout(15000);c.setReadTimeout(30000);int code=c.getResponseCode();if(code==301||code==302||code==303||code==307||code==308){String next=c.getHeaderField("Location");c.disconnect();if(next==null)throw new IOException("Empty redirect");address=new URL(u,next).toString();continue;}if(code!=200){c.disconnect();throw new IOException("Update HTTP "+code);}return new FilterInputStream(c.getInputStream()){@Override public void close()throws IOException{try{super.close();}finally{c.disconnect();}}};}throw new IOException("Too many redirects");}
 private static byte[] read(InputStream source,int limit)throws IOException {try(InputStream in=source;ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1){out.write(b,0,n);if(out.size()>limit)throw new IOException("Data too large");}return out.toByteArray();}}
 private static String digest(File file)throws Exception {MessageDigest md=MessageDigest.getInstance("SHA-256");try(InputStream in=new FileInputStream(file)){byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)md.update(b,0,n);}return hex(md.digest());}
 private static String hex(byte[] b){StringBuilder out=new StringBuilder();for(byte v:b)out.append(String.format(Locale.ROOT,"%02x",v&255));return out.toString();}
 private static String identity(JSONObject e)throws Exception{return hex(MessageDigest.getInstance("SHA-256").digest(e.getString("body").getBytes(StandardCharsets.UTF_8)));}
 private static void atomic(File file,String value)throws IOException {File tmp=new File(file.getParentFile(),file.getName()+".tmp");try(FileOutputStream out=new FileOutputStream(tmp)){out.write(value.getBytes(StandardCharsets.UTF_8));out.getFD().sync();}Files.move(tmp.toPath(),file.toPath(),StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);}
 void close(){worker.shutdownNow();}
}
