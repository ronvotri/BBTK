package com.ronvotri.bbtk;
import android.test.ActivityInstrumentationTestCase2;import android.webkit.*;import java.util.concurrent.*;import java.lang.reflect.*;
@SuppressWarnings("deprecation") public class PackageSmokeTest extends ActivityInstrumentationTestCase2<MainActivity>{
 public PackageSmokeTest(){super(MainActivity.class);}
 private WebView web;
 private String js(String code)throws Exception{CountDownLatch latch=new CountDownLatch(1);String[] result={null};getInstrumentation().runOnMainSync(()->web.evaluateJavascript(code,v->{result[0]=v;latch.countDown();}));assertTrue(latch.await(20,TimeUnit.SECONDS));return result[0];}
 private void bars(MainActivity activity,boolean visible)throws Exception{
  final String[] diagnostic={""};
  for(int i=0;i<80;i++){boolean[] match={false};getInstrumentation().runOnMainSync(()->{
   android.view.View v=activity.getWindow().getDecorView();
   boolean status=false,nav=false,known=true;
   if(android.os.Build.VERSION.SDK_INT>=30){android.view.WindowInsets in=v.getRootWindowInsets();known=in!=null;if(known){status=in.isVisible(android.view.WindowInsets.Type.statusBars());nav=in.isVisible(android.view.WindowInsets.Type.navigationBars());}}
   else{int flags=v.getSystemUiVisibility();status=(flags&android.view.View.SYSTEM_UI_FLAG_FULLSCREEN)==0;nav=(flags&android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION)==0;}
   match[0]=known&&status==visible&&nav==visible;
   diagnostic[0]="status="+status+", nav="+nav+", insetsKnown="+known+", focused="+v.hasWindowFocus()+", uiFlags="+v.getSystemUiVisibility()+", windowFlags="+activity.getWindow().getAttributes().flags+", decor="+v.getWidth()+"x"+v.getHeight()+", web="+web.getWidth()+"x"+web.getHeight();
  });if(match[0]&&Boolean.toString(!visible).equals(js("BBTKNativeHost.isFullscreen()")))return;Thread.sleep(100);}
  fail("System bar visibility mismatch: "+visible+"; "+diagnostic[0]+"; bridge="+js("BBTKNativeHost.isFullscreen()"));
 }
 // The diagnostic emulator must provide real software navigation bars. A blank
 // qemu.hw.mainkeys property alone does not establish their availability.
 private void requireSoftwareNavigation(MainActivity a)throws Exception{
  if(android.os.Build.VERSION.SDK_INT<30)return;
  final String[] info={""};
  for(int i=0;i<40;i++){boolean[] available={false};getInstrumentation().runOnMainSync(()->{
   android.view.WindowInsets in=a.getWindow().getDecorView().getRootWindowInsets();
   if(in!=null){android.graphics.Insets n=in.getInsetsIgnoringVisibility(android.view.WindowInsets.Type.navigationBars());available[0]=n.left>0||n.top>0||n.right>0||n.bottom>0;info[0]=n.toString();}
  });if(available[0])return;Thread.sleep(100);}
  fail("QA device has no software navigation-bar insets; "+info[0]);
 }
 private void ready()throws Exception{for(int i=0;i<600;i++){if("true".equals(js("document.body.dataset.ready==='true'&&!window.__bbtkReloadWitness")))return;Thread.sleep(200);}fail("Packaged game did not become ready");}
 public void testPackagedOriginOfflineSaveAndNarrowBridge()throws Exception{MainActivity activity=getActivity();assertTrue("Launcher icon resource",activity.getApplicationInfo().icon!=0);assertTrue("Adaptive launcher icon avoids legacy icon padding",activity.getPackageManager().getApplicationIcon(activity.getApplicationInfo()) instanceof android.graphics.drawable.AdaptiveIconDrawable);Field field=MainActivity.class.getDeclaredField("web");field.setAccessible(true);web=(WebView)field.get(activity);assertNotNull(web);ready();assertEquals("true",js("BBTKNativeHost.isFullscreen()"));requireSoftwareNavigation(activity);bars(activity,false);js("BBTKNativeHost.toggleFullscreen()");bars(activity,true);getInstrumentation().runOnMainSync(()->activity.onWindowFocusChanged(true));bars(activity,true);js("BBTKNativeHost.toggleFullscreen()");bars(activity,false);getInstrumentation().runOnMainSync(()->activity.onWindowFocusChanged(true));bars(activity,false);assertEquals("\"https://bbtk-web.pages.dev\"",js("location.origin"));assertEquals("\"android\"",js("window.BBTK_NATIVE_CONTAINER"));assertEquals("\"0.1.35\"",js("D.appVersion"));
  assertEquals("true",js("(()=>{if($('characterDialog')?.open)document.querySelector('.characterCard[data-active=true]').click();closeOwnedWindows();world.wild=[];world.path=[];world.cancelTarget();world.setAutoAttack(false);world.coins=43210;return BBTKNativeUpdateSave();})()"));assertEquals("43210",js("JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).coins"));assertEquals("true",js("JSON.parse(BBTKNativeHost.updateStatus()).enabled"));
  assertEquals("true",js("window.__bbtkReloadWitness=true"));getInstrumentation().runOnMainSync(()->web.reload());ready();assertEquals("true",js("BBTKNativeHost.isFullscreen()"));bars(activity,false);assertEquals("43210",js("JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).coins"));assertEquals("1",js("JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).version"));
 }
}
