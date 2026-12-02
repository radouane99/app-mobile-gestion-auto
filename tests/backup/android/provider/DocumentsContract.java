package android.provider;
import android.net.Uri;import android.content.ContentResolver;import java.io.*;
public class DocumentsContract {
 public static class Document{public static final String COLUMN_DISPLAY_NAME="name";}
 public static String getTreeDocumentId(Uri tree){return tree.toString();}public static Uri buildDocumentUriUsingTree(Uri tree,String id){return tree;}
 public static Uri createDocument(ContentResolver resolver,Uri parent,String mime,String filename)throws IOException{File f=new File(parent.file(),filename);if(!parent.file().isDirectory())throw new IOException("Dossier indisponible");if(!f.createNewFile())throw new IOException("Fichier déjà existant");return Uri.parse(f.toURI().toString());}
 public static boolean deleteDocument(ContentResolver resolver,Uri uri){return uri.file().delete();}
}
