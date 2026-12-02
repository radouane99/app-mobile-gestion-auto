package ma.autocarnet;
import android.content.*;import java.io.*;import java.nio.file.*;import java.time.*;import org.json.*;
public class BackupTest {
 static int tests=0;static void check(boolean b){tests++;if(!b)throw new AssertionError("Backup contrôle "+tests);}
 static int count(File folder,String suffix){String[] files=folder.list((dir,name)->name.endsWith(suffix));return files==null?0:files.length;}
 public static void main(String[] args)throws Exception{
  File root=Files.createTempDirectory(new File("build").toPath(),"auto-backup-test-").toFile(),dest=new File(root,"destination");dest.mkdirs();Context c=new Context(new File(root,"data"));String month=YearMonth.now().minusMonths(1).toString();
  JSONObject d=new JSONObject().put("version",1).put("vehicle",new JSONObject().put("name","Test").put("plate","").put("baselineDate",month+"-01").put("baselineKm",1000)).put("entries",new JSONArray().put(new JSONObject().put("id","1").put("date",month+"-02").put("type","oil").put("km",1100).put("cost",500).put("note","")));
  Store.save(c,d.toString());AutoBackupJob.prefs(c).edit().putString("tree",dest.toURI().toString()).putString("reportStart",month).apply();
  File unrelated=new File(dest,"mon-fichier-personnel.zip");Files.write(unrelated.toPath(),new byte[]{1,2});
  AutoBackupJob.runBackup(c,false);check(count(dest,".zip")==2);check(count(dest,".pdf")==1);check(AutoBackupJob.prefs(c).getLong("last",0)>0);
  AutoBackupJob.runBackup(c,false);check(count(dest,".zip")==2);check(count(dest,".pdf")==1);
  for(int i=0;i<4;i++){d.getJSONArray("entries").getJSONObject(0).put("cost",600+i);Store.save(c,d.toString());AutoBackupJob.runBackup(c,false);}
  check(count(dest,".zip")==4);check(count(dest,".pdf")==5);check(unrelated.isFile());check(new JSONArray(AutoBackupJob.prefs(c).getString("copies","[]")).length()==3);
  AutoBackupJob.runBackup(c,true);check(count(dest,".zip")==4);check(count(dest,".pdf")==5);
  File backup=null;for(File f:dest.listFiles())if(f.getName().startsWith("AutoCarnet-auto-")){backup=f;break;}check(backup!=null);try(InputStream in=new FileInputStream(backup)){check(Store.importFile(c,in).contains("entries"));}
  String last=AutoBackupJob.prefs(c).getString("copies","");AutoBackupJob.prefs(c).edit().putString("tree",new File(root,"missing").toURI().toString()).apply();boolean failed=false;try{AutoBackupJob.runBackup(c,true);}catch(Exception e){failed=true;AutoBackupJob.failure(c,e);}check(failed);check(last.equals(AutoBackupJob.prefs(c).getString("copies","")));check(count(dest,".zip")==4);check(!AutoBackupJob.prefs(c).getString("error","").isEmpty());
  AutoBackupJob.prefs(c).edit().putString("tree",dest.toURI().toString()).apply();AutoBackupJob.schedule(c,true);check(c.getSystemService(android.app.job.JobScheduler.class).getPendingJob(AutoBackupJob.DAILY)!=null);check(c.getSystemService(android.app.job.JobScheduler.class).getPendingJob(AutoBackupJob.CHANGE)!=null);
  AutoBackupJob.prefs(c).edit().remove("tree").apply();AutoBackupJob.schedule(c,false);check(c.getSystemService(android.app.job.JobScheduler.class).getPendingJob(AutoBackupJob.DAILY)==null);
  System.out.println(tests+" contrôles sauvegarde automatique réussis : copies, stabilité, rétention, rapports, correction historique, échec sans perte et programmation (adaptateurs Android JVM).");
 }
}
