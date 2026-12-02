package ma.autocarnet;
import org.json.*;
import java.io.*;
public class ReportTest {
 public static void main(String[] args)throws Exception{
  ReportPdf.clock=java.time.Clock.fixed(java.time.Instant.parse("2026-10-27T12:00:00Z"),java.time.ZoneId.of("Africa/Casablanca"));
  JSONObject v=new JSONObject().put("name","Renault Clio - EXEMPLE FICTIF").put("plate","DONNÉES DE DÉMONSTRATION").put("baselineDate","2026-09-30").put("baselineKm",100000);
  JSONArray entries=new JSONArray();String[] types={"fuel","oil","insurance","vignette","inspection","brakes","distribution","reading","rotation","checkup"};
  for(int i=0;i<38;i++){String type=types[i%types.length];JSONObject e=new JSONObject().put("id","e"+i).put("type",type).put("date",String.format("2026-10-%02d",1+i%27)).put("km",100000+(i%27)*50).put("cost",type.equals("reading")||type.equals("checkup")?0:120+i*3).put("note",i%4==0?"Exemple fictif : contrôle et intervention enregistrés au garage. Vérification d’une longue note pour tester les retours à la ligne et les pages suivantes.":"");if(type.equals("fuel"))e.put("liters",10+i).put("full",false);entries.put(e);}
  JSONObject data=new JSONObject().put("version",1).put("vehicle",v).put("entries",entries);
  String before=ReportPdf.fingerprint(data,"2026-10");
  try(OutputStream out=new FileOutputStream("build/report-commands.json")){ReportPdf.write(data,"2026-10",out);}
  JSONObject commands=new JSONObject(new String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get("build/report-commands.json")),"UTF-8"));if(commands.getJSONArray("pages").length()<2)throw new AssertionError("Pagination absente");
  JSONObject extra=new JSONObject().put("id","future").put("date","2026-11-02").put("type","reading").put("km",120000).put("cost",0).put("note","");entries.put(extra);if(!before.equals(ReportPdf.fingerprint(data,"2026-10")))throw new AssertionError("Un autre mois ne doit pas modifier le rapport");
  entries.getJSONObject(0).put("cost",999);if(before.equals(ReportPdf.fingerprint(data,"2026-10")))throw new AssertionError("Une correction historique doit actualiser le rapport");
  JSONObject empty=new JSONObject().put("vehicle",v).put("entries",new JSONArray());try(ByteArrayOutputStream out=new ByteArrayOutputStream()){ReportPdf.write(empty,"2026-09",out);if(out.size()==0)throw new AssertionError();}
  System.out.println("Rapport : pagination, limites des pages, mois vide et empreinte mensuelle vérifiés avec le renderer de production et adaptateurs Canvas JVM.");
 }
}
