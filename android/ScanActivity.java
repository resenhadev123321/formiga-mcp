package dev.formiga.mcp;
import android.app.*;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.Camera;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import android.Manifest;
import com.google.zxing.*;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;

@SuppressWarnings("deprecation")
public class ScanActivity extends Activity implements SurfaceHolder.Callback{
 private Camera camera;
 private SurfaceView view;
 private boolean scanning;
 private long last;
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)preview();
  else requestPermissions(new String[]{Manifest.permission.CAMERA},5);
 }
 @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] status){
  if(status.length>0&&status[0]==0)preview();else finish();
 }
 private void preview(){
  view=new SurfaceView(this);view.getHolder().addCallback(this);setContentView(view);
  Toast.makeText(this,"Centralize o QR Code do Formiga MCP",Toast.LENGTH_LONG).show();
 }
 @Override protected void onResume(){super.onResume();if(view!=null&&view.getHolder().getSurface().isValid())surfaceCreated(view.getHolder());}
 @Override protected void onPause(){release();super.onPause();}
 private void release(){if(camera!=null){camera.setPreviewCallback(null);camera.stopPreview();camera.release();camera=null;}}
 @Override public void surfaceDestroyed(SurfaceHolder h){release();}
 @Override public void surfaceChanged(SurfaceHolder h,int format,int w,int height){}
 @Override public void surfaceCreated(SurfaceHolder holder){
  if(camera!=null)return;
  try{
   camera=Camera.open();camera.setDisplayOrientation(90);
   Camera.Parameters p=camera.getParameters();
   if(p.getSupportedFocusModes().contains("continuous-picture"))p.setFocusMode("continuous-picture");
   camera.setParameters(p);camera.setPreviewDisplay(holder);
   camera.setPreviewCallback((data,c)->{
    if(scanning||System.currentTimeMillis()-last<280)return;
    last=System.currentTimeMillis();scanning=true;
    Camera.Size size=c.getParameters().getPreviewSize();
    byte[] bytes=data.clone();
    new Thread(()->{
     try{
      PlanarYUVLuminanceSource src=new PlanarYUVLuminanceSource(bytes,size.width,size.height,0,0,size.width,size.height,false);
      String value=new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(src))).getText();
      if(value.matches("[0-9.]+:[0-9]+:[a-f0-9]{64}:[a-f0-9]{64}")){
       runOnUiThread(()->{setResult(RESULT_OK,new Intent().putExtra("value",value));finish();});return;
      }
     }catch(Exception ignored){}
     runOnUiThread(()->scanning=false);
    }).start();
   });
   camera.startPreview();
  }catch(Exception e){Toast.makeText(this,"Use o código de pareamento manual.",Toast.LENGTH_LONG).show();finish();}
 }
}
