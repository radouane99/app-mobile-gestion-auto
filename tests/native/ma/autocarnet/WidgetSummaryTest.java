package ma.autocarnet;
import java.time.LocalDate;import org.json.*;
public class WidgetSummaryTest {
 static void check(boolean x){if(!x)throw new AssertionError("Widget summary");}
 static JSONObject entry(String id,String type,String date,int km,double cost,boolean hasKm){return new JSONObject().put("id",id).put("type",type).put("date",date).put("km",km).put("cost",cost).put("hasKm",hasKm);}
 public static void main(String[] args)throws Exception{
  JSONObject v=new JSONObject().put("baselineKm",62000).put("oilInterval",10000).put("oilMonths",12).put("tireMonths",60);
  JSONObject oil=entry("oil","oil","2026-09-28",62500,500,true).put("oilPlan",new JSONObject().put("km",8000).put("months",6));
  JSONObject d=new JSONObject().put("vehicle",v).put("entries",new JSONArray().put(oil).put(entry("fuel","fuel","2026-11-01",64500,200,true)).put(entry("wash","wash","2026-11-02",0,40,false)).put(entry("future","fuel","2026-12-01",99999,900,true)));
  WidgetSummary.Value s=WidgetSummary.calculate(d,LocalDate.parse("2026-11-07"));check(s.paid==240);check(s.oilKm==6000);check(s.dueDate.equals("2027-03-28"));check(s.dueType.equals("oil"));
  oil.put("hasKm",false);check(WidgetSummary.calculate(d,LocalDate.parse("2026-11-07")).oilKm==null);oil.put("hasKm",true);
  d.getJSONArray("entries").put(entry("reading","reading","2026-11-06",71000,0,true));check(WidgetSummary.calculate(d,LocalDate.parse("2026-11-07")).oilKm==-500);
  check(WidgetSummary.calculate(d,LocalDate.parse("2026-12-02")).paid==900);
  d.put("entries",new JSONArray());s=WidgetSummary.calculate(d,LocalDate.parse("2026-11-07"));check(s.paid==0&&s.dueDate.isEmpty()&&s.oilKm==null);
  check(WidgetSummary.action("reading").equals("reading"));check(WidgetSummary.action(null).isEmpty());check(WidgetSummary.action("javascript:alert(1)").isEmpty());
  System.out.println("Widget: gross paid monthly, rollover, real odometer, no future readings, oil overrides, unknown readings and action allowlist passed.");
 }
}
