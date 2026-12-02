package ma.autocarnet;
import android.content.Context;
import java.io.*;
import java.nio.file.*;
import java.util.zip.*;
import org.json.*;

public class StoreTest {
 static int checks=0;
 static void check(boolean test){checks++;if(!test)throw new AssertionError("Contrôle "+checks);}
 static byte[] zip(String[] names,byte[][] contents)throws Exception{ByteArrayOutputStream bytes=new ByteArrayOutputStream();try(ZipOutputStream z=new ZipOutputStream(bytes)){for(int i=0;i<names.length;i++){z.putNextEntry(new ZipEntry(names[i]));z.write(contents[i]);z.closeEntry();}}return bytes.toByteArray();}
 static void rejects(Context c,byte[] bytes)throws Exception{boolean rejected=false;try{Store.importFile(c,new ByteArrayInputStream(bytes));}catch(Exception e){rejected=true;}check(rejected);}
 public static void main(String[] args)throws Exception{
   File root=Files.createTempDirectory(new File("build").toPath(),"store-test-").toFile();Context a=new Context(new File(root,"a")),b=new Context(new File(root,"b"));
   byte[] photo="test-photo-content".getBytes("UTF-8");String id=Store.hash(photo)+".jpg";
   JSONObject d=new JSONObject().put("version",1).put("vehicle",new JSONObject()).put("entries",new JSONArray().put(new JSONObject().put("id","1").put("photos",new JSONArray().put(new JSONObject().put("id",id).put("kind","pompe")))));
   String json=d.toString();Files.write(Store.photo(a,id).toPath(),photo);Store.save(a,json);check(Store.load(a).equals(json));
   ByteArrayOutputStream backup=new ByteArrayOutputStream();Store.exportZip(a,json,backup);
   String restored=Store.importFile(b,new ByteArrayInputStream(backup.toByteArray()));check(restored.equals(json));check(java.util.Arrays.equals(Files.readAllBytes(Store.photo(b,id).toPath()),photo));Store.save(b,restored);check(Store.load(b).equals(json));
   String legacy="{\"version\":1,\"entries\":[]}";check(Store.importFile(b,new ByteArrayInputStream(legacy.getBytes("UTF-8"))).equals(legacy));
   rejects(b,zip(new String[]{"carnet.json","../outside.jpg"},new byte[][]{json.getBytes("UTF-8"),photo}));
   rejects(b,zip(new String[]{"carnet.json","photos/"+id},new byte[][]{json.getBytes("UTF-8"),"corruption".getBytes("UTF-8")}));
   rejects(b,zip(new String[]{"carnet.json"},new byte[][]{json.getBytes("UTF-8")}));
   rejects(b,zip(new String[]{"photos/"+id},new byte[][]{photo}));
   check(Store.load(b).equals(json));
   Context partsContext=new Context(new File(root,"parts"));byte[] second="photo-piece".getBytes("UTF-8");String secondId=Store.hash(second)+".jpg";Files.write(Store.photo(a,secondId).toPath(),second);JSONObject withPart=new JSONObject(json).put("parts",new JSONArray().put(new JSONObject().put("id","piece1").put("photos",new JSONArray().put(new JSONObject().put("id",secondId).put("kind","facture")))));ByteArrayOutputStream allBackup=new ByteArrayOutputStream();Store.exportZip(a,withPart.toString(),allBackup);String restoredParts=Store.importFile(partsContext,new ByteArrayInputStream(allBackup.toByteArray()));check(restoredParts.contains("piece1"));check(Store.photo(partsContext,secondId).isFile());check(Store.photo(partsContext,id).isFile());
   boolean badPath=false;try{Store.photo(a,"../../outside.jpg");}catch(IOException e){badPath=true;}check(badPath);
   String missing=json.replace(id,"a".repeat(64)+".jpg");boolean failed=false;try{Store.save(b,missing);}catch(Exception e){failed=true;}check(failed);check(Store.load(b).equals(json));
   boolean oversized=false;try{Store.save(b," ".repeat(16000001));}catch(IOException e){oversized=e.getMessage().contains("16 Mo");}check(oversized);check(Store.load(b).equals(json));
   java.time.LocalDate due=java.time.LocalDate.parse("2026-12-31");
   check(ReminderRules.stage(java.time.LocalDate.parse("2026-11-29"),due,false)==null);
   check("month".equals(ReminderRules.stage(java.time.LocalDate.parse("2026-11-30"),due,false)));
   check("month".equals(ReminderRules.stage(java.time.LocalDate.parse("2026-12-23"),due,false)));
   check("week".equals(ReminderRules.stage(java.time.LocalDate.parse("2026-12-24"),due,false)));
   check("due".equals(ReminderRules.stage(due,due,false)));
   check("due".equals(ReminderRules.stage(due.plusDays(10),due,false)));
   check("km".equals(ReminderRules.stage(due.minusMonths(3),due,true)));
   check("month".equals(ReminderRules.stage(java.time.LocalDate.parse("2026-02-28"),java.time.LocalDate.parse("2026-03-31"),false)));
   check("month".equals(ReminderRules.stage(java.time.LocalDate.parse("2024-02-29"),java.time.LocalDate.parse("2024-03-31"),false)));
   System.out.println(checks+" contrôles Store et rappels réels réussis : ZIP photos, compatibilité JSON, corruption, chemins, données préservées, rappels 1 mois / 1 semaine / échéance (adaptateurs Android de test JVM).");
 }
}
