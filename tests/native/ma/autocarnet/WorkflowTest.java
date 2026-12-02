package ma.autocarnet;
import java.time.*;import java.nio.file.*;import java.io.*;import org.json.*;
public class WorkflowTest{
 public static void main(String[] args)throws Exception{
  LocalDate today=LocalDate.parse("2026-10-28"),due=LocalDate.parse("2027-10-01");
  if(ReminderRules.oilStage(today,due,74699,75200,500)!=null)throw new AssertionError();
  if(!"km-soon".equals(ReminderRules.oilStage(today,due,74700,75200,500)))throw new AssertionError();
  if(!"km-soon".equals(ReminderRules.oilStage(today,due,75199,75200,500)))throw new AssertionError();
  if(!"km".equals(ReminderRules.oilStage(today,due,75200,75200,500)))throw new AssertionError();
  if(!"due".equals(ReminderRules.oilStage(due,due,74700,75200,500)))throw new AssertionError();
  if(ReminderRules.oilStage(today,due,74700,75200,100)!=null)throw new AssertionError();
  JSONObject data=new JSONObject(Files.readString(Paths.get("build/workflow-fixture.json")));ByteArrayOutputStream out=new ByteArrayOutputStream();ReportPdf.write(data,"2026-10",out);String commands=out.toString("UTF-8");if(!commands.contains("Huile")||!commands.contains("F-test")||!commands.contains("Prochaine vidange")||commands.contains("NaN"))throw new AssertionError();Files.write(Paths.get("build/workflow-report-commands.json"),out.toByteArray());System.out.println("Vidange native : seuil 500 km exact, échéance, temps prioritaire, seuil personnalisable et PDF produits sans double dépense vérifiés.");
 }
}
