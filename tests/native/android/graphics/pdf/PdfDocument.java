package android.graphics.pdf;
import android.graphics.Canvas;
import java.io.*;
import org.json.*;
public class PdfDocument {
 public static class PageInfo {public static class Builder {public Builder(int w,int h,int n){}public PageInfo create(){return new PageInfo();}}}
 public static class Page {private final Canvas canvas=new Canvas();public Canvas getCanvas(){return canvas;}}
 private final JSONArray pages=new JSONArray();public Page startPage(PageInfo info){return new Page();}public void finishPage(Page p){pages.put(p.getCanvas().commands);}
 // The host adapter emits draw commands; render-report-preview.py turns them into a PDF.
 public void writeTo(OutputStream out)throws IOException{out.write(new JSONObject().put("pages",pages).toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));}
 public void close(){}
}
