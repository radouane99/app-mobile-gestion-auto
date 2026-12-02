package ma.autocarnet;
import android.content.Context;
import java.io.*;import java.nio.file.*;import java.util.*;import org.json.*;
public class RoadTest {
 static void check(boolean x){if(!x)throw new AssertionError("Road test failed");}
 static String report(Context c,JSONObject d,JSONObject o)throws Exception{ByteArrayOutputStream out=new ByteArrayOutputStream();RoadReport.write(c,d,o,out);return out.toString("UTF-8");}
 public static void main(String[] args)throws Exception{
  Context c=new Context(Files.createTempDirectory(Paths.get("build"),"road-test-").toFile());
  java.awt.image.BufferedImage img=new java.awt.image.BufferedImage(1000,600,java.awt.image.BufferedImage.TYPE_INT_RGB);java.awt.Graphics2D g=img.createGraphics();g.setColor(new java.awt.Color(215,239,233));g.fillRect(0,0,1000,600);g.setColor(new java.awt.Color(20,65,57));g.setFont(new java.awt.Font("Arial",java.awt.Font.BOLD,36));g.drawString("ETAT DU VEHICULE - PHOTO FICTIVE",60,280);g.dispose();ByteArrayOutputStream bytes=new ByteArrayOutputStream();javax.imageio.ImageIO.write(img,"jpg",bytes);String photo=Store.hash(bytes.toByteArray())+".jpg";Store.writeAttachment(c,photo,bytes.toByteArray());
  byte[] pdfBytes="%PDF-1.4 test attachment".getBytes("UTF-8");String attachment=Store.hash(pdfBytes)+".pdf";Store.writeAttachment(c,attachment,pdfBytes);
  JSONObject p=new JSONObject().put("id",photo).put("kind","autre").put("view","front").put("addedAt","2026-11-07T10:00:00Z");
  JSONObject session=new JSONObject().put("id","before").put("capturedDate","2026-10-29").put("addedAt","2026-11-07T10:00:00Z").put("km",64084).put("location","Lieu fictif").put("note","SESSIONSECRET").put("photos",new JSONArray().put(p));
  JSONObject item=new JSONObject().put("id","case1").put("title","Dommage de stationnement - EXEMPLE").put("date","2026-11-01").put("status","open").put("createdAt","2026-11-07T10:00:00Z").put("updatedAt","2026-11-07T10:00:00Z").put("note","CASESECRET").put("beforeId","before").put("afterId","").put("amountDue",900).put("expectedRefund",200).put("entryIds",new JSONArray().put("paid1")).put("refunds",new JSONArray().put(new JSONObject().put("date","2026-11-03").put("amount",100).put("note","Remboursement partiel"))).put("photos",new JSONArray().put(new JSONObject(p.toString()).put("id",attachment)));
  JSONObject d=new JSONObject().put("vehicle",new JSONObject().put("name","Véhicule fictif").put("plate","SECRETPLATE")).put("entries",new JSONArray().put(new JSONObject().put("id","paid1").put("type","repair").put("date","2026-11-02").put("km",0).put("hasKm",false).put("cost",300).put("note","Paiement fictif"))).put("roadCases",new JSONArray().put(item)).put("conditionSessions",new JSONArray().put(session));
  d.getJSONObject("vehicle").put("baselineDate","2026-10-01").put("baselineKm",64000);
  String fingerprint=ReportPdf.fingerprint(d,"2026-11");item.getJSONArray("refunds").getJSONObject(0).put("amount",101);check(!fingerprint.equals(ReportPdf.fingerprint(d,"2026-11")));item.getJSONArray("refunds").getJSONObject(0).put("amount",100);
  check(Store.photoIds(d).equals(new HashSet<>(Arrays.asList(photo,attachment))));Store.save(c,d.toString());ByteArrayOutputStream backup=new ByteArrayOutputStream();Store.exportZip(c,d.toString(),backup);Context restored=new Context(Files.createTempDirectory(Paths.get("build"),"road-restored-").toFile());String raw=Store.importFile(restored,new ByteArrayInputStream(backup.toByteArray()));check(raw.equals(d.toString()));check(Store.photo(restored,photo).isFile()&&Store.photo(restored,attachment).isFile());
  check(RoadReport.refunds(d,"2026-10")==0);check(RoadReport.refunds(d,"2026-11")==100);check(RoadReport.refunds(d,"2026")==100);
  JSONObject options=new JSONObject().put("caseId","case1").put("sessionIds",new JSONArray().put("before")).put("photos",true).put("notes",false).put("costs",false);
  String minimal=report(c,d,options);check(!minimal.contains("CASESECRET")&&!minimal.contains("SESSIONSECRET")&&!minimal.contains("SECRETPLATE"));check(minimal.contains("\"kind\":\"image\""));check(minimal.contains("2026-10-29"));check(minimal.contains("2026-11-07"));check(!minimal.contains("300,00"));
  options.put("notes",true).put("costs",true);String full=report(c,d,options);check(full.contains("CASESECRET")&&full.contains("SESSIONSECRET"));check(full.contains("300,00")&&full.contains("100,00")&&full.contains("200,00"));Files.write(Paths.get("build/road-commands.json"),full.getBytes("UTF-8"));
  boolean failed=false;try{report(c,d,new JSONObject(options.toString()).put("sessionIds",new JSONArray().put("foreign")));}catch(Exception e){failed=true;}check(failed);
  ByteArrayOutputStream financial=new ByteArrayOutputStream();try(ReportPdf.Layout layout=new ReportPdf.Layout("TEST","Finance","Fictif")){RoadReport.finance(layout,d,"2026-11",300);layout.finish();layout.doc.writeTo(financial);}check(financial.toString("UTF-8").contains("200,00"));
  System.out.println("Road native: ZIP restore with JPG/PDF, separate cash periods, PDF selection/privacy, dates, images and net totals passed.");
 }
}
