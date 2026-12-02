package android.content;
import java.io.*;import java.util.*;
public class Context {
 private File root;private final Map<String,SharedPreferences> prefs=new HashMap<>();private final android.app.job.JobScheduler jobs=new android.app.job.JobScheduler();
 public Context(){this(new File("build/backup-context"));}public Context(File f){root=f;root.mkdirs();}public File getFilesDir(){return root;}public SharedPreferences getSharedPreferences(String n,int mode){return prefs.computeIfAbsent(n,k->new SharedPreferences());}public ContentResolver getContentResolver(){return new ContentResolver();}public <T>T getSystemService(Class<T> type){return type.cast(jobs);}
}
