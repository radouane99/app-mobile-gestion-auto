package ma.autocarnet;import org.json.*;import java.nio.file.*;import java.io.*;import java.util.*;
public class EngineCoachTest {
 static int checks=0;static void check(boolean value){checks++;if(!value)throw new AssertionError("Coach natif "+checks);}
 public static void main(String[] args)throws Exception{
  ReportPdf.clock=java.time.Clock.fixed(java.time.Instant.parse("2026-10-27T12:00:00Z"),java.time.ZoneId.of("Africa/Casablanca"));JSONObject data=new JSONObject(Files.readString(Paths.get("build/coach-fixture.json"))),expected=new JSONObject(Files.readString(Paths.get("build/coach-expected.json")));List<JSONObject> list=EngineCoach.assessed(data);JSONArray statuses=expected.getJSONArray("statuses");check(list.size()==statuses.length());for(int i=0;i<list.size();i++)check(list.get(i).getString("status").equals(statuses.getString(i)));JSONObject month=EngineCoach.month(data,"2026-09"),wanted=expected.getJSONObject("summary");check(Math.abs(month.getDouble("rate")-wanted.getDouble("rate"))<1e-10);check(month.getDouble("km")==wanted.getDouble("km"));check(month.getBoolean("complete")==wanted.getBoolean("complete"));check(month.getInt("highCount")==2);check(month.getBoolean("repeated"));
  JSONObject changed=new JSONObject(data.toString());changed.getJSONArray("entries").getJSONObject(4).getJSONObject("context").put("mode","highway");check(EngineCoach.assessed(changed).get(3).getString("status").equals("learning"));
  String before=ReportPdf.fingerprint(data,"2026-09");data.getJSONArray("entries").getJSONObject(1).put("liters",25);check(!before.equals(ReportPdf.fingerprint(data,"2026-09")));data.getJSONArray("entries").getJSONObject(1).put("liters",24);
  try(OutputStream out=new FileOutputStream("build/coach-commands.json")){ReportPdf.write(data,"2026-09",out);}String commands=Files.readString(Paths.get("build/coach-commands.json"));check(commands.contains("Consommation : repères personnalisés"));check(commands.contains("Hausse répétée"));check(commands.contains("EXEMPLE FICTIF"));
  System.out.println(checks+" contrôles coach natif réussis : parité JS/Java, statuts, contexte, empreinte historique et section PDF.");
 }
}
