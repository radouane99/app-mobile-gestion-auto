package android.graphics;
import org.json.*;
public class Canvas {
 public final JSONArray commands=new JSONArray();
 public void drawText(String text,float x,float y,Paint p){
  if(x<0||y<0||y>842||x+p.measureText(text)>596)throw new AssertionError("Texte hors page: "+text);
  commands.put(new JSONObject().put("kind","text").put("text",text).put("x",x).put("y",y).put("size",p.getTextSize()).put("color",p.getColor()).put("bold",p.bold()));
 }
 public void drawRect(float left,float top,float right,float bottom,Paint p){commands.put(new JSONObject().put("kind","rect").put("left",left).put("top",top).put("right",right).put("bottom",bottom).put("color",p.getColor()));}
 public void drawBitmap(Bitmap bitmap,Object source,RectF target,Paint p){if(target.left<0||target.top<0||target.right>595||target.bottom>780)throw new AssertionError("Image hors page");commands.put(new JSONObject().put("kind","image").put("path",bitmap.path).put("left",target.left).put("top",target.top).put("right",target.right).put("bottom",target.bottom).put("color",0));}
}
