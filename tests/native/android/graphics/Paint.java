package android.graphics;
public class Paint {
 public static final int ANTI_ALIAS_FLAG=1;private float size=12;private int color;private Typeface typeface=Typeface.SANS_SERIF;
 public Paint(int flags){}public void setTextSize(float s){size=s;}public void setColor(int c){color=c;}public void setTypeface(Typeface t){typeface=t;}
 public float getTextSize(){return size;}public int getColor(){return color;}public boolean bold(){return typeface.style==Typeface.BOLD;}
 public float measureText(String s){java.awt.Font f=new java.awt.Font("Arial",bold()?java.awt.Font.BOLD:java.awt.Font.PLAIN,1).deriveFont(size);return(float)f.getStringBounds(s,new java.awt.font.FontRenderContext(null,true,true)).getWidth();}
 public int breakText(String s,boolean forward,float max,float[] widths){int count=0;while(count<s.length()&&measureText(s.substring(0,count+1))<=max)count++;return count;}
}
