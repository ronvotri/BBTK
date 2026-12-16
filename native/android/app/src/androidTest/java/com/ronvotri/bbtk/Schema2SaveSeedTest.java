package com.ronvotri.bbtk;
import android.test.ActivityInstrumentationTestCase2;
import android.webkit.WebView;
import java.lang.reflect.Field;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
/** Seed a real released schema2 save. This does not certify legacy fullscreen toggles. */
@SuppressWarnings("deprecation")
public class Schema2SaveSeedTest extends ActivityInstrumentationTestCase2<MainActivity>{
 public Schema2SaveSeedTest(){super(MainActivity.class);}
 private WebView web;
 private String js(String code)throws Exception{CountDownLatch latch=new CountDownLatch(1);String[] result={null};getInstrumentation().runOnMainSync(()->web.evaluateJavascript(code,v->{result[0]=v;latch.countDown();}));assertTrue(latch.await(20,TimeUnit.SECONDS));return result[0];}
 private void ready()throws Exception{for(int i=0;i<600;i++){if("true".equals(js("document.body.dataset.ready==='true'&&!window.__bbtkReloadWitness")))return;Thread.sleep(200);}fail("Released schema2 did not become ready");}
 public void testSeedReleasedSave()throws Exception{
  MainActivity a=getActivity();long installedBuild=a.getPackageManager().getPackageInfo(a.getPackageName(),0).getLongVersionCode();assertTrue(installedBuild>=26);try(java.io.InputStream in=a.getAssets().open("native-config.json")){org.json.JSONObject cfg=new org.json.JSONObject(new String(in.readAllBytes(),java.nio.charset.StandardCharsets.UTF_8));assertEquals(installedBuild,cfg.getLong("build"));assertEquals(2,cfg.getInt("schema"));assertTrue(cfg.getString("feed").endsWith("/candidate-pc.json"));}Field f=MainActivity.class.getDeclaredField("web");f.setAccessible(true);web=(WebView)f.get(a);assertNotNull(web);ready();
  assertEquals("\"https://bbtk-web.pages.dev\"",js("location.origin"));assertEquals("\"android\"",js("window.BBTK_NATIVE_CONTAINER"));assertEquals("true",js("JSON.parse(BBTKNativeHost.updateStatus()).enabled"));
  assertEquals("true",js("(()=>{if($('characterDialog')?.open)document.querySelector('.characterCard[data-active=true]').click();closeOwnedWindows();world.wild=[];world.path=[];world.cancelTarget();world.setAutoAttack(false);world.coins=43210;return BBTKNativeUpdateSave();})()"));
  assertEquals("43210",js("JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).coins"));
  assertEquals("true",js("window.__bbtkReloadWitness=true"));getInstrumentation().runOnMainSync(()->web.reload());ready();
  assertEquals("43210",js("JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).coins"));assertEquals("1",js("JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).version"));
  assertEquals(34L,installedBuild);
  Field uf=MainActivity.class.getDeclaredField("updater");uf.setAccessible(true);
  NativeUpdater u=(NativeUpdater)uf.get(a);
  u.command("check","");
  for(int i=0;i<900;i++){
   org.json.JSONObject st=new org.json.JSONObject(u.status());
   if(st.optBoolean("ready")){
    assertTrue(st.getBoolean("auto"));assertEquals(35,st.getInt("latestBuild"));
    java.io.File apk=new java.io.File(a.getFilesDir(),"native-updates/ready.apk");
    assertEquals(st.getLong("total"),apk.length());
    try(java.io.FileInputStream in=new java.io.FileInputStream(apk);
        java.io.FileOutputStream out=new java.io.FileOutputStream(new java.io.File(a.getExternalFilesDir(null),"live.apk"))){
     byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
    }
    return;
   }
   if("error".equals(st.optString("phase")))fail(st.toString());
   Thread.sleep(500);
  }
  fail(u.status());
 }
}
