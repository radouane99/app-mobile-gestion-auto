package android.net;
public class Uri {private final String value;private Uri(String s){value=s;}public static Uri parse(String s){return new Uri(s);}public String toString(){return value;}public java.io.File file(){return new java.io.File(java.net.URI.create(value));}}
