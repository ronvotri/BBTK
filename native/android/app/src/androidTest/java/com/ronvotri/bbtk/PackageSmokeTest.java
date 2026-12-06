package com.ronvotri.bbtk;
import android.test.ActivityInstrumentationTestCase2;import android.webkit.*;import java.util.concurrent.*;import java.lang.reflect.*;
@SuppressWarnings("deprecation") public class PackageSmokeTest extends ActivityInstrumentationTestCase2<MainActivity>{
 public PackageSmokeTest(){super(MainActivity.class);}
 private WebView web;
 private String js(String code)throws Exception{CountDownLatch latch=new CountDownLatch(1);String[] result={null};getInstrumentation().runOnMainSync(()->web.evaluateJavascript(code,v->{result[0]=v;latch.countDown();}));assertTrue(latch.await(20,TimeUnit.SECONDS));return result[0];}
 private void ready()throws Exception{for(int i=0;i<600;i++){if("true".equals(js("document.body.dataset.ready==='true'&&!window.__bbtkReloadWitness")))return;Thread.sleep(200);}fail("Packaged game did not become ready");}
 public void testPackagedOriginOfflineSaveAndNarrowBridge()throws Exception{MainActivity activity=getActivity();assertTrue("Launcher icon resource",activity.getApplicationInfo().icon!=0);assertNotNull(activity.getPackageManager().getApplicationIcon(activity.getApplicationInfo()));Field field=MainActivity.class.getDeclaredField("web");field.setAccessible(true);web=(WebView)field.get(activity);assertNotNull(web);ready();assertEquals("\"https://bbtk-web.pages.dev\"",js("location.origin"));assertEquals("\"android\"",js("window.BBTK_NATIVE_CONTAINER"));assertEquals("\"0.1.35\"",js("D.appVersion"));
  assertEquals("true",js("(()=>{if($('characterDialog')?.open)document.querySelector('.characterCard[data-active=true]').click();closeOwnedWindows();world.wild=[];world.path=[];world.cancelTarget();world.setAutoAttack(false);world.coins=43210;return BBTKNativeUpdateSave();})()"));assertEquals("43210",js("JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).coins"));assertEquals("true",js("JSON.parse(BBTKNativeHost.updateStatus()).enabled"));
  assertEquals("true",js("window.__bbtkReloadWitness=true"));getInstrumentation().runOnMainSync(()->web.reload());ready();assertEquals("43210",js("JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).coins"));assertEquals("1",js("JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).version"));
 }
}
