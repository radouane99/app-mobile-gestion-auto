package android.graphics;
public class BitmapFactory {
 public static class Options {public boolean inJustDecodeBounds;public int outWidth,outHeight,inSampleSize=1;}
 public static Bitmap decodeFile(String path,Options opts){try{java.awt.image.BufferedImage image=javax.imageio.ImageIO.read(new java.io.File(path));if(image==null)return null;opts.outWidth=image.getWidth();opts.outHeight=image.getHeight();if(opts.inJustDecodeBounds)return null;return new Bitmap(path,image.getWidth(),image.getHeight());}catch(Exception e){return null;}}
}
