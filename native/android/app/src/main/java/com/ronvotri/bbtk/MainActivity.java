package com.ronvotri.bbtk;

import android.app.*;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.content.*;
import android.net.Uri;
import android.hardware.input.InputManager;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class MainActivity extends Activity implements InputManager.InputDeviceListener {
 private static final String HOST="bbtk-web.pages.dev";
 private NativeUpdater updater;private volatile boolean immersive=true;private WebView web;private android.widget.FrameLayout shell;private volatile String safeArea="{\"top\":0,\"right\":0,\"bottom\":0,\"left\":0}"; private final Handler ui=new Handler(Looper.getMainLooper());
 private final Set<Integer> keys=new HashSet<>();
 private final Map<String,String> allowed=new HashMap<>();private InputDevice device;private long sequence=0;
 private volatile String rendererIdentity="{}";private boolean focused=false,loaded=false,resumed=false;private android.webkit.ValueCallback<Uri[]> chooser;
 private String pendingExport;private final Runnable heartbeat=new Runnable(){public void run(){emit();ui.postDelayed(this,200);}};
 @Override public void onCreate(Bundle state){super.onCreate(state);
  if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
  try{ByteArrayOutputStream bytes=new ByteArrayOutputStream();try(InputStream in=getAssets().open("www/native-files.json")){byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1){bytes.write(b,0,n);if(bytes.size()>180000)throw new IOException("Manifest too large");}}JSONObject manifest=new JSONObject(new String(bytes.toByteArray(),StandardCharsets.UTF_8));JSONObject files=manifest.getJSONObject("files");for(Iterator<String> it=files.keys();it.hasNext();){String f=it.next();allowed.put(f,files.getJSONObject(f).getString("mime"));}}catch(Exception e){new AlertDialog.Builder(this).setMessage("Gói BBTK thiếu manifest đã kiểm chứng.").setPositiveButton("Đóng",(d,w)->finish()).show();return;}
  try{updater=new NativeUpdater(this);}catch(Exception e){throw new IllegalStateException("Native update configuration invalid",e);}
  web=new WebView(this);shell=new android.widget.FrameLayout(this);
  getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(0xff080f19));shell.setBackgroundColor(0xff080f19);web.setBackgroundColor(0xff080f19);
  shell.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));
  shell.setOnApplyWindowInsetsListener((v,insets)->{applyGameInsets(v,insets);return insets;});
  setContentView(shell);applyFullscreen();
  web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);
  web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.getSettings().setMediaPlaybackRequiresUserGesture(true);WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
  web.addJavascriptInterface(new HostBridge(),"BBTKNativeHost");
  web.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){return resource(r.getUrl());}
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();return !owned(u)||!(u.getPath().equals("/")||u.getPath().equals("/index.html"));}
   @Override public void onPageFinished(WebView v,String url){loaded=owned(Uri.parse(url));try{android.content.pm.PackageInfo info=WebView.getCurrentWebViewPackage();JSONObject data=new JSONObject();data.put("package",info==null?"unknown":info.packageName);data.put("version",info==null?"unknown":info.versionName);data.put("hardwareAccelerated",v.isHardwareAccelerated());rendererIdentity=data.toString();}catch(Exception ignored){}emitSafeArea();emit();}
  });
  web.setWebChromeClient(new WebChromeClient(){@Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){if(chooser!=null)chooser.onReceiveValue(null);chooser=callback;Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("application/json");try{startActivityForResult(i,41);}catch(Exception e){chooser.onReceiveValue(null);chooser=null;}return true;}});
  ((InputManager)getSystemService(INPUT_SERVICE)).registerInputDeviceListener(this,ui);
  web.loadUrl("https://"+HOST+"/");ui.postDelayed(heartbeat,200);
 }
 private boolean owned(Uri u){return "https".equals(u.getScheme())&&HOST.equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443);}
 private WebResourceResponse resource(Uri u){
  try{String p=u.getPath();String file=p.equals("/")?"index.html":p.substring(1);if(!owned(u)||!file.matches("[A-Za-z0-9_.-]+")||!allowed.containsKey(file))throw new IOException("Not packaged");
   Map<String,String> headers=new HashMap<>();headers.put("Cache-Control","no-store");headers.put("X-Content-Type-Options","nosniff");return new WebResourceResponse(allowed.get(file),"UTF-8",200,"OK",headers,getAssets().open("www/"+file));
  }catch(Exception e){return new WebResourceResponse("text/plain","UTF-8",404,"Not packaged",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));}
 }
 private boolean controller(InputDevice d,int source){return d!=null&&((source&InputDevice.SOURCE_GAMEPAD)==InputDevice.SOURCE_GAMEPAD||(source&InputDevice.SOURCE_JOYSTICK)==InputDevice.SOURCE_JOYSTICK||(d.getSources()&InputDevice.SOURCE_GAMEPAD)==InputDevice.SOURCE_GAMEPAD||(d.getSources()&InputDevice.SOURCE_JOYSTICK)==InputDevice.SOURCE_JOYSTICK);}
 @Override public boolean dispatchKeyEvent(KeyEvent e){InputDevice d=e.getDevice();int k=e.getKeyCode();
  if(controller(d,e.getSource())&&(k==KeyEvent.KEYCODE_BUTTON_L2||k==KeyEvent.KEYCODE_BUTTON_R2)){boolean changed=select(d);if(e.getAction()==KeyEvent.ACTION_UP)changed=keys.remove(k)||changed;else if(e.getAction()==KeyEvent.ACTION_DOWN)changed=keys.add(k)||changed;if(changed)emit();} // Observe, never consume L2/R2; Chromium receives the original event.
  return super.dispatchKeyEvent(e);
 }
 // Analog motion already reaches WebView's Gamepad API through super.
 // Native fallback uses key trigger edges only; do not serialize and inject
 // every high-frequency joystick sample into the renderer.
 @Override public boolean dispatchGenericMotionEvent(MotionEvent e){InputDevice d=e.getDevice();if(controller(d,e.getSource())&&select(d))emit();return super.dispatchGenericMotionEvent(e);}
 private boolean select(InputDevice d){if(device==null||device.getId()!=d.getId()){keys.clear();device=d;return true;}return false;}
 private JSONObject snapshot(){JSONObject s=new JSONObject();try{s.put("schema",1);s.put("sequence",++sequence);s.put("deviceId",device==null?-1:device.getId());s.put("name",device==null?"":device.getName());s.put("connected",device!=null&&InputDevice.getDevice(device.getId())!=null);s.put("focused",focused);s.put("keys",new JSONArray(new TreeSet<>(keys)));s.put("axes",new JSONObject());}catch(Exception ignored){}return s;}
 private void emit(){if(loaded&&web!=null){String json=snapshot().toString();web.evaluateJavascript("window.BBTKNativePad&&window.BBTKNativePad.receive("+json+")",null);}}
 private void applyGameInsets(View view,WindowInsets insets){
  int left=0,top=0,right=0,bottom=0;
  if(Build.VERSION.SDK_INT>=30){android.graphics.Insets edge=insets.getInsetsIgnoringVisibility(WindowInsets.Type.displayCutout()|(immersive?0:WindowInsets.Type.systemBars()));left=edge.left;top=edge.top;right=edge.right;bottom=edge.bottom;}
  else if(immersive){if(Build.VERSION.SDK_INT>=28){DisplayCutout c=insets.getDisplayCutout();if(c!=null){left=c.getSafeInsetLeft();top=c.getSafeInsetTop();right=c.getSafeInsetRight();bottom=c.getSafeInsetBottom();}}}
  else{left=insets.getSystemWindowInsetLeft();top=insets.getSystemWindowInsetTop();right=insets.getSystemWindowInsetRight();bottom=insets.getSystemWindowInsetBottom();}
  // Keep the map behind the cutout in immersive mode, not the interactive HUD.
  view.setPadding(immersive?0:left,immersive?0:top,immersive?0:right,immersive?0:bottom);
  float density=getResources().getDisplayMetrics().density;
  String next;
  try{
   JSONObject geometry=new JSONObject();
   geometry.put("left",immersive?left/density:0);geometry.put("top",immersive?top/density:0);
   geometry.put("right",immersive?right/density:0);geometry.put("bottom",immersive?bottom/density:0);
   // Optional precise cutout metadata. The JS layout falls back to the
   // full safe inset unless the native geometry agrees with its viewport.
   if(immersive&&top>0&&Build.VERSION.SDK_INT>=28&&view.getWidth()>0){
    DisplayCutout cutout=insets.getDisplayCutout();
    if(cutout!=null&&(Build.VERSION.SDK_INT<30||cutout.getWaterfallInsets().top==0)){
     JSONArray bounds=new JSONArray();int maxBottom=0;boolean complete=true;
     for(android.graphics.Rect rect:cutout.getBoundingRects()){
      if(rect.top>=top||rect.bottom<=0)continue;
      if(rect.top<0||rect.bottom<=rect.top||rect.bottom>top||rect.left<0||rect.right>view.getWidth()||rect.right<=rect.left){complete=false;break;}
      JSONObject r=new JSONObject();r.put("left",rect.left/density);r.put("right",rect.right/density);r.put("top",rect.top/density);r.put("bottom",rect.bottom/density);bounds.put(r);maxBottom=Math.max(maxBottom,rect.bottom);
     }
     if(complete&&bounds.length()>0&&maxBottom==top){geometry.put("viewportWidth",view.getWidth()/density);geometry.put("topCutouts",bounds);}
    }
   }
   next=geometry.toString();
  }catch(JSONException e){next="{\"left\":"+(immersive?left/density:0)+",\"top\":"+(immersive?top/density:0)+",\"right\":"+(immersive?right/density:0)+",\"bottom\":"+(immersive?bottom/density:0)+"}";}
  if(!next.equals(safeArea)){safeArea=next;emitSafeArea();}
 }
 private void emitSafeArea(){if(loaded&&web!=null)web.evaluateJavascript("window.dispatchEvent(new CustomEvent('bbtk-native-safe-area',{detail:"+safeArea+"}))",null);}
 // Native fullscreen only; preserve explicit exit until next Activity launch.
 private void applyFullscreen(){
  View decor=getWindow().getDecorView();
  if(Build.VERSION.SDK_INT>=28){WindowManager.LayoutParams attrs=getWindow().getAttributes();int mode=immersive?(Build.VERSION.SDK_INT>=30?WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS:WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES):WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT;if(attrs.layoutInDisplayCutoutMode!=mode){attrs.layoutInDisplayCutoutMode=mode;getWindow().setAttributes(attrs);}}
  if(Build.VERSION.SDK_INT>=30){WindowInsetsController controller=getWindow().getInsetsController();if(controller!=null){controller.setSystemBarsBehavior(immersive?WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE:WindowInsetsController.BEHAVIOR_DEFAULT);if(immersive)controller.hide(WindowInsets.Type.systemBars());else controller.show(WindowInsets.Type.systemBars());}}
  else{int layout=View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION;decor.setSystemUiVisibility(layout|(immersive?View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION:0));}
  decor.requestApplyInsets();if(shell!=null)shell.requestApplyInsets();
 }
 private void emitAudioLifecycle(boolean foreground){if(loaded&&web!=null)web.evaluateJavascript("window.dispatchEvent(new CustomEvent('bbtk-native-audio-lifecycle',{detail:{foreground:"+foreground+"}}))",null);}
 @Override public void onWindowFocusChanged(boolean hasFocus){super.onWindowFocusChanged(hasFocus);focused=hasFocus;if(hasFocus){applyFullscreen();if(resumed)emitAudioLifecycle(true);}if(!hasFocus){keys.clear();}emit();}
 @Override protected void onPause(){resumed=false;emitAudioLifecycle(false);focused=false;keys.clear();emit();super.onPause();if(web!=null)web.onPause();}
 @Override protected void onResume(){super.onResume();resumed=true;applyFullscreen();if(web!=null){web.onResume();emitAudioLifecycle(true);}}
 @Override public void onInputDeviceRemoved(int id){if(device!=null&&device.getId()==id){keys.clear();device=null;emit();}}
 @Override public void onInputDeviceAdded(int id){} @Override public void onInputDeviceChanged(int id){onInputDeviceRemoved(id);}
 @Override protected void onDestroy(){if(updater!=null)updater.close();ui.removeCallbacks(heartbeat);((InputManager)getSystemService(INPUT_SERVICE)).unregisterInputDeviceListener(this);if(web!=null){web.removeJavascriptInterface("BBTKNativeHost");web.destroy();}super.onDestroy();}
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==41&&chooser!=null){chooser.onReceiveValue(null);chooser=null;if(result==RESULT_OK&&data!=null&&data.getData()!=null&&"content".equals(data.getData().getScheme()))try(InputStream in=getContentResolver().openInputStream(data.getData());ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1){out.write(b,0,n);if(out.size()>4000000)throw new IOException("Save too large");}String text=new String(out.toByteArray(),StandardCharsets.UTF_8);new JSONObject(text);web.evaluateJavascript("window.BBTKNativeImportSave&&window.BBTKNativeImportSave("+JSONObject.quote(text)+")",null);}catch(Exception e){new AlertDialog.Builder(this).setMessage("Không đọc được JSON đã chọn. Bản lưu hiện tại vẫn được giữ.").setPositiveButton("Đóng",null).show();}}if(request==42){String text=pendingExport;pendingExport=null;if(result==RESULT_OK&&data!=null&&text!=null)try(OutputStream out=getContentResolver().openOutputStream(data.getData())){out.write(text.getBytes(StandardCharsets.UTF_8));}catch(Exception e){new AlertDialog.Builder(this).setMessage("Không xuất được save. Bản lưu trong ứng dụng vẫn còn.").setPositiveButton("Đóng",null).show();}}}
 private class HostBridge {
  @JavascriptInterface public String platform(){return "android";}
  @JavascriptInterface public String rendererInfo(){return rendererIdentity;}
  @JavascriptInterface public String updateStatus(){return updater==null?"{}":updater.status();}
  @JavascriptInterface public void update(String command,String argument){if(command==null||argument==null||argument.length()>100||!Arrays.asList("check","download","auto","apply").contains(command))return;ui.post(()->{if(web==null||!owned(Uri.parse(web.getUrl())))return;if(command.equals("apply"))web.evaluateJavascript("typeof BBTKNativeUpdateSave==='function'&&BBTKNativeUpdateSave()",value->{if("true".equals(value))updater.command(command,argument);});else updater.command(command,argument);});}
  @JavascriptInterface public boolean isFullscreen(){return immersive;}
  @JavascriptInterface public String safeAreaInsets(){return safeArea;}
  @JavascriptInterface public void toggleFullscreen(){ui.post(()->{if(web==null||!owned(Uri.parse(web.getUrl())))return;immersive=!immersive;applyFullscreen();web.evaluateJavascript("window.dispatchEvent(new CustomEvent('bbtk-native-fullscreen',{detail:{enabled:"+immersive+"}}))",null);});}
  @JavascriptInterface public void exportSave(String text){if(text==null||text.length()>4000000||pendingExport!=null)return;try{new JSONObject(text);}catch(Exception e){return;}ui.post(()->{if(web==null||pendingExport!=null||!owned(Uri.parse(web.getUrl())))return;pendingExport=text;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("application/json");i.putExtra(Intent.EXTRA_TITLE,"PokeBBTK-save.json");try{startActivityForResult(i,42);}catch(Exception e){pendingExport=null;}});}
 }
}
