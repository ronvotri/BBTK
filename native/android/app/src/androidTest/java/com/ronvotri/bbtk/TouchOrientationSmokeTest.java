package com.ronvotri.bbtk;
import android.test.ActivityInstrumentationTestCase2;
import android.content.pm.ActivityInfo;
import android.view.View;
import android.webkit.WebView;
import java.lang.reflect.Field;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
@SuppressWarnings("deprecation")
public class TouchOrientationSmokeTest extends ActivityInstrumentationTestCase2<MainActivity>{
 public TouchOrientationSmokeTest(){super(MainActivity.class);}
 private WebView web;
 private String js(String code)throws Exception{CountDownLatch l=new CountDownLatch(1);String[] r={null};getInstrumentation().runOnMainSync(()->web.evaluateJavascript(code,v->{r[0]=v;l.countDown();}));assertTrue(l.await(20,TimeUnit.SECONDS));return r[0];}
 private void check(MainActivity a,View shell,int mode,boolean portrait)throws Exception{
  getInstrumentation().runOnMainSync(()->a.setRequestedOrientation(mode));
  String check="(()=>{const s=document.getElementById('stage');if(document.body.dataset.ready!=='true'||!s)return false;const r=s.getBoundingClientRect(),v=visualViewport;return BBTKNativeHost.isFullscreen()&&document.body.classList.contains('"+(portrait?"touch-portrait-v2":"touch-landscape-v2")+"')&&Math.abs(r.top-v.offsetTop)<2&&Math.abs(r.left-v.offsetLeft)<2&&Math.abs(r.width-v.width)<2&&Math.abs(r.height-v.height)<2&&getComputedStyle(document.getElementById('movePad')).opacity==='"+(portrait?"1":"0")+"'&&JSON.parse(BBTKNativeHost.safeAreaInsets()).top>=0;})()";
  for(int i=0;i<200;i++){boolean[] full={false};getInstrumentation().runOnMainSync(()->{View decor=a.getWindow().getDecorView();full[0]=(portrait?web.getHeight()>web.getWidth():web.getWidth()>web.getHeight())&&shell.getPaddingTop()==0&&shell.getPaddingBottom()==0&&shell.getPaddingLeft()==0&&shell.getPaddingRight()==0&&web.getWidth()==shell.getWidth()&&web.getHeight()==shell.getHeight()&&shell.getWidth()==decor.getWidth()&&shell.getHeight()==decor.getHeight();});if(full[0]&&"true".equals(js(check))){if(!portrait)return;String layout=js("(()=>{const box=id=>document.getElementById(id).getBoundingClientRect(),p=box('partyButton'),s=box('portraitHudStack'),m=box('miniMapButton'),d=box('dock'),a=box('autoAttackButton'),o=box('otherButton'),skill=document.querySelector('#skills .skill');if(!skill)return false;const k=skill.getBoundingClientRect();return s.top>=p.bottom+4&&s.right<=m.left-2&&s.bottom<=d.top-3&&o.top>=k.bottom-1&&o.top-k.bottom<=9&&Math.abs(a.top-o.top)<=1;})()");if("true".equals(layout))return;}Thread.sleep(200);}
  fail("Native viewport or touch profile not fullscreen: "+portrait+" "+js("JSON.stringify({w:innerWidth,h:innerHeight,body:document.body.className,platform:window.BBTK_NATIVE_CONTAINER,coarse:matchMedia('(pointer:coarse)').matches,anyCoarse:matchMedia('(any-pointer:coarse)').matches,touchPoints:navigator.maxTouchPoints,safe:BBTKNativeHost.safeAreaInsets()})"));
 }
 public void testNativePortraitAndLandscape()throws Exception{
  MainActivity a=getActivity();Field f=MainActivity.class.getDeclaredField("web");f.setAccessible(true);web=(WebView)f.get(a);Field s=MainActivity.class.getDeclaredField("shell");s.setAccessible(true);View shell=(View)s.get(a);
  try{check(a,shell,ActivityInfo.SCREEN_ORIENTATION_PORTRAIT,true);check(a,shell,ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE,false);check(a,shell,ActivityInfo.SCREEN_ORIENTATION_PORTRAIT,true);}
  finally{getInstrumentation().runOnMainSync(()->a.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED));}
 }
}
