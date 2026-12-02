package ma.autocarnet;
import android.content.Context;
import java.io.*;import java.nio.file.*;import org.json.*;
public class ResaleTest {
 static int count=0;static void check(boolean value){count++;if(!value)throw new AssertionError("Dossier contrôle "+count);}
 static String export(Context c,JSONObject d,JSONObject options)throws Exception{ByteArrayOutputStream out=new ByteArrayOutputStream();ResalePdf.write(c,d,options,out);return out.toString("UTF-8");}
 public static void main(String[] args)throws Exception{
  ReportPdf.clock=java.time.Clock.fixed(java.time.Instant.parse("2026-10-27T12:00:00Z"),java.time.ZoneId.of("Africa/Casablanca"));
  Context c=new Context(Files.createTempDirectory(new File("build").toPath(),"resale-test-").toFile());
  java.awt.image.BufferedImage image=new java.awt.image.BufferedImage(1000,600,java.awt.image.BufferedImage.TYPE_INT_RGB);java.awt.Graphics2D g=image.createGraphics();g.setColor(java.awt.Color.WHITE);g.fillRect(0,0,1000,600);g.setColor(java.awt.Color.BLACK);g.setFont(new java.awt.Font("Arial",java.awt.Font.BOLD,36));g.drawString("JUSTIFICATIF FICTIF - EXEMPLE",60,120);g.setFont(new java.awt.Font("Arial",java.awt.Font.PLAIN,26));g.drawString("Facture de demonstration uniquement",60,210);g.drawString("Huile moteur Diesel : reference a renseigner",60,270);g.dispose();ByteArrayOutputStream b=new ByteArrayOutputStream();javax.imageio.ImageIO.write(image,"jpg",b);byte[] bytes=b.toByteArray();String photo=Store.hash(bytes)+".jpg";Files.write(Store.photo(c,photo).toPath(),bytes);
  JSONObject e=new JSONObject().put("id","oil-1").put("type","oil").put("date","2026-10-01").put("km",123456).put("cost",777).put("note","SECRETNOTE").put("photos",new JSONArray().put(new JSONObject().put("id",photo).put("kind","facture")));
  JSONObject part=new JSONObject().put("id","part-1").put("name","Filtre à gasoil - EXEMPLE").put("brand","Exemple").put("reference","REF-DEMO-123").put("spec","Spécification à recopier du constructeur").put("installedDate","2026-10-01").put("installedKm",123456).put("warrantyEnd","2027-10-01").put("note","SECRET-PART-NOTE").put("photos",new JSONArray().put(new JSONObject().put("id",photo).put("kind","facture")));
  JSONObject data=new JSONObject().put("vehicle",new JSONObject().put("name","Renault Clio - EXEMPLE FICTIF").put("plate","PRIVATEPLATE")).put("assistance",new JSONObject().put("note","SECRETASSIST")).put("entries",new JSONArray().put(e)).put("parts",new JSONArray().put(part));
  JSONObject options=new JSONObject().put("entryIds",new JSONArray().put("oil-1")).put("photoIds",new JSONArray().put(photo)).put("includePlate",false).put("includeCost",false).put("includeNotes",false).put("includeParts",true);
  String commands=export(c,data,options);check(!commands.contains("PRIVATEPLATE"));check(!commands.contains("SECRETNOTE"));check(!commands.contains("SECRET-PART-NOTE"));check(!commands.contains("SECRETASSIST"));check(!commands.contains("777"));check(commands.contains("REF-DEMO-123"));check(commands.contains("Diesel / Gasoil"));check(commands.contains("\"kind\":\"image\""));Files.write(Paths.get("build/resale-commands.json"),commands.getBytes("UTF-8"));
  options.put("includePlate",true).put("includeCost",true).put("includeNotes",true);String full=export(c,data,options);check(full.contains("PRIVATEPLATE"));check(full.contains("SECRETNOTE"));check(full.contains("777,00"));check(full.contains("SECRET-PART-NOTE"));check(!full.contains("SECRETASSIST"));
  boolean failed=false;try{export(c,data,new JSONObject().put("entryIds",new JSONArray().put("missing")));}catch(Exception err){failed=true;}check(failed);
  failed=false;try{export(c,data,new JSONObject().put("entryIds",new JSONArray().put("oil-1")).put("photoIds",new JSONArray().put("a".repeat(64)+".jpg")));}catch(Exception err){failed=true;}check(failed);
  System.out.println(count+" contrôles dossier revente réussis : sélection, confidentialité, références, justificatifs et pagination (Canvas JVM).");
 }
}
