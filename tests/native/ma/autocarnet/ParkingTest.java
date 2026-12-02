package ma.autocarnet;
import android.content.Context;import org.json.*;import java.io.*;import java.nio.file.*;
public class ParkingTest{
 public static void main(String[] args)throws Exception{
  if(!ParkingRules.coordinates(0,0)||ParkingRules.coordinates(91,0)||ParkingRules.coordinates(Double.NaN,2))throw new AssertionError();
  if(!ParkingRules.fresh(100000000000L,99000000000L)||ParkingRules.fresh(100000000000L,1)||ParkingRules.fresh(100,101))throw new AssertionError();
  if(!ParkingRules.map(34.0209,-6.8416,true).contains("destination=34.0209000%2C-6.8416000&travelmode=walking")||!ParkingRules.map(0,0,false).startsWith("https://www.google.com/maps/search/"))throw new AssertionError();
  JSONObject d=new JSONObject(Files.readString(Paths.get("build/workflow-fixture.json")));File folder=Files.createTempDirectory(new File("build").toPath(),"parking-backup-").toFile();Context a=new Context(new File(folder,"source")),b=new Context(new File(folder,"restore"));byte[] photo="PARKING EXEMPLE FICTIF".getBytes("UTF-8");String id=Store.hash(photo)+".jpg";Files.write(Store.photo(a,id).toPath(),photo);d.put("parking",new JSONObject().put("label","EXEMPLE FICTIF B14").put("note","niveau -2").put("latitude",34.0209).put("longitude",-6.8416).put("accuracy",12).put("capturedAt","2026-10-28T10:00:00Z").put("savedAt","2026-10-28T10:00:01Z").put("photos",new JSONArray().put(new JSONObject().put("id",id).put("kind","autre"))));ByteArrayOutputStream out=new ByteArrayOutputStream();Store.exportZip(a,d.toString(),out);String restored=Store.importFile(b,new ByteArrayInputStream(out.toByteArray()));if(!new JSONObject(restored).getJSONObject("parking").getString("label").contains("B14")||!Store.photo(b,id).isFile())throw new AssertionError();System.out.println("Parking natif : coordonnées, fraîcheur des points, liens Maps à pied, ZIP avec photo et position restaurées vérifiés.");
 }
}
