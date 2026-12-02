package android.content;import java.io.*;import android.net.Uri;import android.database.Cursor;
public class ContentResolver {public OutputStream openOutputStream(Uri uri,String mode)throws IOException{return new FileOutputStream(uri.file());}public Cursor query(Uri uri,String[] projection,String selection,String[] args,String order){return new Cursor(uri.file().getName());}}
