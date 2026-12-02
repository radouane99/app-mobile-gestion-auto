package android.graphics;
public class Typeface {public static final Typeface SANS_SERIF=new Typeface(0);public static final int NORMAL=0,BOLD=1;public final int style;Typeface(int s){style=s;}public static Typeface create(Typeface base,int style){return new Typeface(style);}}
