package ma.autocarnet;import org.json.*;
public class FuelTrendTest {
 public static void main(String[] args)throws Exception{
  JSONArray entries=new JSONArray();for(int i=0;i<4;i++)entries.put(new JSONObject().put("id","f"+i).put("type","fuel").put("date","2026-10-0"+(i+1)).put("km",100000+i*500).put("liters",i==3?40:25).put("full",true));JSONObject d=new JSONObject().put("entries",entries);JSONObject trend=FuelTrend.analyze(d);if(trend==null||!trend.getBoolean("alert")||trend.getDouble("baseline")!=5||trend.getDouble("last")!=8)throw new AssertionError();entries.getJSONObject(3).put("liters",25);if(FuelTrend.analyze(d).getBoolean("alert"))throw new AssertionError();entries.getJSONObject(3).put("full",false);if(FuelTrend.analyze(d)!=null)throw new AssertionError();System.out.println("Consommation Diesel : hausse, référence pondérée, cycles complets et données insuffisantes vérifiés.");
 }
}
