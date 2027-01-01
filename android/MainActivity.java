package dev.formiga.mcp;
import android.app.*;
import android.os.Bundle;
import android.content.*;
import android.net.Uri;
import android.webkit.*;
import android.widget.*;
import android.view.*;
import java.io.*;
import java.net.*;
import java.security.*;
import java.security.cert.*;
import java.util.concurrent.*;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.*;
import org.json.*;

public class MainActivity extends Activity {
 private WebView web;
 private final ExecutorService jobs=Executors.newSingleThreadExecutor();
 private static final String DOMAIN="https://formiga.invalid";
 private String base,token,fingerprint;
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  FrameLayout outer=new FrameLayout(this);
  outer.setFitsSystemWindows(true);
  outer.setBackgroundColor(0xfff6f3ea);
  web=new WebView(this);
  outer.addView(web);
  setContentView(outer);
  WebSettings settings=web.getSettings();
  settings.setJavaScriptEnabled(true);
  settings.setDomStorageEnabled(true);
  settings.setAllowFileAccess(false);
  settings.setAllowContentAccess(false);
  settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    String u=r.getUrl().toString();
    if(u.equals(DOMAIN+"/")||u.startsWith(DOMAIN+"/assets/")){
     String name=u.equals(DOMAIN+"/")?"index.html":r.getUrl().getLastPathSegment();
     if(name!=null&&name.matches("[a-zA-Z0-9._-]+")){
      String mime=name.endsWith(".js")?"application/javascript":name.endsWith(".css")?"text/css":name.endsWith(".webp")?"image/webp":name.endsWith("woff2")?"font/woff2":"text/html";
      try{return new WebResourceResponse(mime,mime.startsWith("text")||name.endsWith(".js")?"UTF-8":null,getAssets().open(name));}catch(Exception ignored){}
     }
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  web.addJavascriptInterface(new Bridge(),"FormigaAndroid");
  web.loadUrl(DOMAIN+"/");
 }
 @Override protected void onDestroy(){jobs.shutdownNow();web.removeJavascriptInterface("FormigaAndroid");web.destroy();super.onDestroy();}
 @Override public void onActivityResult(int request,int result,Intent intent){
  super.onActivityResult(request,result,intent);
  if(request==20&&result==RESULT_OK&&intent!=null)web.evaluateJavascript("window.scanned("+JSONObject.quote(intent.getStringExtra("value"))+")",null);
 }
 public class Bridge{
  @JavascriptInterface public void scan(){runOnUiThread(()->startActivityForResult(new Intent(MainActivity.this,ScanActivity.class),20));}
  @JavascriptInterface public void logout(){jobs.execute(()->{token=null;base=null;fingerprint=null;});}
  @JavascriptInterface public void copy(String value){runOnUiThread(()->((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Formiga MCP",value)));}
  @JavascriptInterface public void request(String id,String method,String route,String body){
   jobs.execute(()->{
    try{send(id,method,route,body);}
    catch(Exception e){respond(id,500,"{\"error\":\"Confira o código, o Wi-Fi e a conexão com o PC.\"}");}
   });
  }
 }
 private void respond(String id,int status,String text){
  String js="window.onNative("+JSONObject.quote(id)+","+status+","+JSONObject.quote(text)+")";
  runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript(js,null);});
 }
 private void send(String id,String method,String route,String body)throws Exception{
  if(!method.matches("POST|GET|PUT"))throw new IOException();
  boolean pair=route.equals("/pair");
  if(pair){
   String[] parts=new JSONObject(body).getString("value").split(":");
   if(parts.length!=4||!parts[0].matches("(10\\.|192\\.168\\.|172\\.(1[6-9]|2[0-9]|3[01])\\.)[0-9.]+")||!parts[1].matches("[0-9]{1,5}")||!parts[2].matches("[a-f0-9]{64}")||!parts[3].matches("[a-f0-9]{64}"))throw new IOException();
   if(!InetAddress.getByName(parts[0]).isSiteLocalAddress())throw new IOException();
   token=null;
   base="https://"+parts[0]+":"+parts[1];
   fingerprint=parts[2];
   body=new JSONObject().put("code",parts[3]).toString();
  }else if(token==null||!route.matches("/api/(overview|ai(/(test|draft))?|tunnel(/(start|stop))?|responses[?a-zA-Z0-9=&-]*|forms(/(delete|[a-f0-9-]+))?|urls(/delete|[?a-zA-Z0-9=&-]*)?|submit/[a-f0-9-]+)"))throw new IOException();
  final byte[] pinBytes=fingerprint.getBytes(StandardCharsets.US_ASCII);
  SSLContext ctx=SSLContext.getInstance("TLS");
  ctx.init(null,new TrustManager[]{new X509TrustManager(){
   public X509Certificate[] getAcceptedIssuers(){return new X509Certificate[0];}
   public void checkClientTrusted(X509Certificate[] chain,String type)throws CertificateException{throw new CertificateException();}
   public void checkServerTrusted(X509Certificate[] chain,String type)throws CertificateException{
    try{
     byte[] digest=MessageDigest.getInstance("SHA-256").digest(chain[0].getEncoded());
     StringBuilder hex=new StringBuilder();
     for(byte b:digest)hex.append(String.format(java.util.Locale.ROOT,"%02x",b&255));
     if(!MessageDigest.isEqual(pinBytes,hex.toString().getBytes(StandardCharsets.US_ASCII)))throw new CertificateException();
    }catch(Exception e){throw new CertificateException(e);}
   }
  }},new SecureRandom());
  URL url=new URL(base+route);
  HttpsURLConnection c=(HttpsURLConnection)url.openConnection(Proxy.NO_PROXY);
  c.setSSLSocketFactory(ctx.getSocketFactory());
  c.setHostnameVerifier((hostname,session)->url.getHost().equals(hostname));
  c.setInstanceFollowRedirects(false);
  c.setUseCaches(false);
  c.setConnectTimeout(7000);c.setReadTimeout(route.equals("/api/tunnel/start")?150000:route.startsWith("/api/ai/")?125000:35000);
  c.setRequestMethod(method);
  c.setRequestProperty("Connection","close");
  c.setRequestProperty("Content-Type","application/json");
  if(!pair)c.setRequestProperty("Authorization","Bearer "+token);
  try{
   if(!method.equals("GET")){
    c.setDoOutput(true);
    try(OutputStream out=c.getOutputStream()){out.write(body.getBytes(StandardCharsets.UTF_8));}
   }
   int status=c.getResponseCode();
   String response="{}";
   InputStream raw=status>=400?c.getErrorStream():c.getInputStream();
   if(raw!=null)try(InputStream input=raw; ByteArrayOutputStream output=new ByteArrayOutputStream()){
    byte[] buf=new byte[8192];int len;
    while((len=input.read(buf))!=-1){if(output.size()>16000000)throw new IOException();output.write(buf,0,len);}
    response=output.toString("UTF-8");
   }
   if(pair&&status==200){token=new JSONObject(response).getString("token");response="{}";}
   respond(id,status,response);
  }finally{c.disconnect();}
 }
}
