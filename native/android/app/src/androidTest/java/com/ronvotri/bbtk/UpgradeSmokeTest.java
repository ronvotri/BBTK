package com.ronvotri.bbtk;
import android.test.ActivityInstrumentationTestCase2;import android.webkit.*;import java.lang.reflect.*;import java.util.concurrent.*;
@SuppressWarnings("deprecation") public class UpgradeSmokeTest extends ActivityInstrumentationTestCase2<MainActivity>{
 public UpgradeSmokeTest(){super(MainActivity.class);}
 public void testInstallOverPreservesSave()throws Exception{MainActivity a=getActivity();assertEquals(11,a.getPackageManager().getPackageInfo(a.getPackageName(),0).getLongVersionCode());Field f=MainActivity.class.getDeclaredField("web");f.setAccessible(true);WebView web=(WebView)f.get(a);for(int i=0;i<600;i++){CountDownLatch latch=new CountDownLatch(1);String[] result={null};getInstrumentation().runOnMainSync(()->web.evaluateJavascript("document.body.dataset.ready==='true'&&JSON.parse(localStorage.getItem('pokebbtk-standalone-v001')).coins===43210",v->{result[0]=v;latch.countDown();}));assertTrue(latch.await(20,TimeUnit.SECONDS));if("true".equals(result[0]))return;Thread.sleep(200);}fail("Install-over lost save or failed startup");}
}
