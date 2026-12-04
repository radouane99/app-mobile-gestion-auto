package ma.autocarnet;

import android.app.*;

import android.content.*;

import android.os.Build;

import android.content.pm.PackageManager;

import org.json.*;

import java.time.*;

import java.time.temporal.ChronoUnit;

import java.util.*;



public class ReminderReceiver extends BroadcastReceiver {

  static final String CHANNEL="echeances";

  static android.content.SharedPreferences prefs(Context c){return c.getSharedPreferences("rappels",0);}

  static void channel(Context c){c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(CHANNEL,"Échéances voiture",NotificationManager.IMPORTANCE_DEFAULT));}

  static boolean allowed(Context c){channel(c);NotificationManager nm=c.getSystemService(NotificationManager.class);return (Build.VERSION.SDK_INT<33||c.checkSelfPermission("android.permission.POST_NOTIFICATIONS")==PackageManager.PERMISSION_GRANTED)&&nm.areNotificationsEnabled()&&nm.getNotificationChannel(CHANNEL).getImportance()!=NotificationManager.IMPORTANCE_NONE;}

  static PendingIntent alarm(Context c){return PendingIntent.getBroadcast(c,40,new Intent(c,ReminderReceiver.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}

  static void schedule(Context c){

    AlarmManager am=c.getSystemService(AlarmManager.class);am.cancel(alarm(c));

    if(!prefs(c).getBoolean("enabled",false)){cancelOdoAlarm(c);return;}

    Calendar next=Calendar.getInstance();next.set(Calendar.HOUR_OF_DAY,9);next.set(Calendar.MINUTE,0);next.set(Calendar.SECOND,0);next.set(Calendar.MILLISECOND,0);if(next.getTimeInMillis()<=System.currentTimeMillis())next.add(Calendar.DATE,1);

    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),alarm(c));
    scheduleOdoAlarm(c);

  }

  static void notify(Context c,int id,String title,String text){

    if(!allowed(c))return;

    if(AppLock.enabled(c)){title="AutoCarnet";text="Une échéance ou un rapport vous attend. Déverrouillez l’application pour consulter les détails.";}

    Intent open=new Intent(c,MainActivity.class);open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);

    PendingIntent pi=PendingIntent.getActivity(c,0,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);

    int icon=c.getResources().getIdentifier("ic_notification","drawable",c.getPackageName());

    Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(icon!=0?icon:android.R.drawable.ic_popup_reminder).setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(pi).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE).build();

    c.getSystemService(NotificationManager.class).notify(id,n);

  }

  private static void checkRoad(Context c,JSONObject data)throws Exception{
    JSONArray cases=data.optJSONArray("roadCases");if(cases==null)return;for(int i=0;i<cases.length();i++){JSONObject item=cases.getJSONObject(i);String id=item.getString("id"),due=item.optString("due"),status=item.optString("status");int noticeId=400000000+(id.hashCode()&0x0fffffff);if(due.isEmpty()||status.equals("paid")||status.equals("closed")){c.getSystemService(NotificationManager.class).cancel(noticeId);continue;}long days=java.time.temporal.ChronoUnit.DAYS.between(LocalDate.now(),LocalDate.parse(due));String stage=days<0?"overdue":days==0?"today":days<=1?"day":days<=7?"week":days<=30?"month":"";if(stage.isEmpty())continue;String key="road-"+id,token=due+":"+stage;if(token.equals(prefs(c).getString(key,"")))continue;notify(c,noticeId,"AutoCarnet · échéance du dossier",item.getString("title")+" · date saisie : "+due+". Vérifiez le paiement ou les démarches à effectuer.");prefs(c).edit().putString(key,token).apply();}
  }
  private static void checkOdometerReminder(Context c, JSONObject data, JSONObject vehicle, JSONArray entries) {
    final int notificationId = 352;
    String mode = prefs(c).getString("odo_mode", "smart3");
    if ("off".equals(mode)) {
      c.getSystemService(NotificationManager.class).cancel(notificationId);
      return;
    }
    if ("daily".equals(mode)) {
      // Daily custom-hour notification is triggered by the dedicated custom-hour alarm (ODO_DAILY_ACTION)
      LocalDate today = LocalDate.now();
      for (int i = 0; i < entries.length(); i++) {
        JSONObject entry = entries.optJSONObject(i);
        if (entry != null && entry.optBoolean("hasKm", true) && entry.optInt("km", 0) > 0 && today.toString().equals(entry.optString("date"))) {
          c.getSystemService(NotificationManager.class).cancel(notificationId);
          return;
        }
      }
      return;
    }
    boolean explicitDriving = data.optBoolean("drivingReminder", false);
    boolean smartNudge = data.optBoolean("odometerNudge", true);
    if (!explicitDriving && !smartNudge) {
      c.getSystemService(NotificationManager.class).cancel(notificationId);
      return;
    }
    LocalDate today = LocalDate.now();
    String latest = vehicle.optInt("baselineKm", 0) > 0 ? vehicle.optString("baselineDate") : "";
    int latestKm = vehicle.optInt("baselineKm", 0);
    int readingCount = latestKm > 0 ? 1 : 0;
    for (int i = 0; i < entries.length(); i++) {
      JSONObject entry = entries.optJSONObject(i);
      if (entry == null || !entry.optBoolean("hasKm", true) || entry.isNull("km")) continue;
      int ekm = entry.optInt("km", 0);
      if (ekm <= 0) continue;
      readingCount++;
      String day = entry.optString("date");
      if (day.compareTo(latest) > 0 || (day.equals(latest) && ekm > latestKm)) {
        latest = day;
        latestKm = ekm;
      }
    }
    if (!explicitDriving && readingCount < 2) return;
    int thresholdDays = explicitDriving ? 2 : 3;
    String lastNotice = prefs(c).getString("odometer-last-notice", "");
    String reference = latest.compareTo(lastNotice) > 0 ? latest : lastNotice;
    if (!reference.isEmpty() && ChronoUnit.DAYS.between(LocalDate.parse(reference), today) < thresholdDays) {
      if (latest.equals(today.toString())) c.getSystemService(NotificationManager.class).cancel(notificationId);
      return;
    }
    notifyInteractiveOdometer(c, data, latestKm, latest, false);
    prefs(c).edit().putString("odometer-last-notice", today.toString()).apply();
  }

  static void check(Context c){

    if(!prefs(c).getBoolean("enabled",false)||!allowed(c))return;

    try {

      String raw=Store.load(c);if(raw.isEmpty())return;JSONObject data=new JSONObject(raw),v=data.getJSONObject("vehicle");JSONArray entries=data.getJSONArray("entries");int km=v.getInt("baselineKm");Map<String,JSONObject> latest=new HashMap<>();
      checkOdometerReminder(c,data,v,entries);
      checkLowFuelAlert(c,data,v,entries);
      checkRoad(c,data);

      for(int i=0;i<entries.length();i++){JSONObject e=entries.getJSONObject(i);if(e.optBoolean("hasKm",true))km=Math.max(km,e.getInt("km"));String type=e.getString("type");if(!Arrays.asList("oil","tires","insurance","vignette","inspection").contains(type))continue;

        String when=e.optString("coverageStart",e.getString("date"));JSONObject old=latest.get(type);if(old==null||when.compareTo(old.optString("coverageStart",old.getString("date")))>0||(when.equals(old.optString("coverageStart",old.getString("date")))&&e.getInt("km")>=old.getInt("km")))latest.put(type,e);

      }

      for(String type:Arrays.asList("oil","tires","insurance","vignette","inspection")){

        JSONObject e=latest.get(type);int nid=100+Arrays.asList("oil","tires","insurance","vignette","inspection").indexOf(type);

        if(type.equals("tires")){c.getSystemService(NotificationManager.class).cancel(nid);continue;}

        if(e==null){c.getSystemService(NotificationManager.class).cancel(nid);continue;}

        String title=type.equals("oil")?"Vidange":type.equals("tires")?"Pneus":type.equals("insurance")?"Assurance":type.equals("vignette")?"Vignette":"Visite technique";

        LocalDate due;boolean kmDue=false;String detail="";int targetKm=-1,warnKm=0;

        if(type.equals("oil")||type.equals("tires")){String p=type.equals("oil")?"oil":"tire";JSONObject plan=e.optJSONObject("oilPlan");int months=plan!=null?plan.getInt("months"):v.getInt(p+"Months"),interval=plan!=null?plan.getInt("km"):v.getInt(p+"Interval");due=LocalDate.parse(e.getString("date")).plusMonths(months);int next=e.getInt("km")+interval;targetKm=next;warnKm=plan!=null?plan.getInt("warnKm"):v.optInt("oilWarnKm",500);kmDue=km>=next;detail=" · dernier compteur réel : "+km+" km · compteur cible : "+next+" km";}

        else {String end=e.optString("reminderDate",e.optString("coverageEnd",""));if(end.isEmpty()){c.getSystemService(NotificationManager.class).cancel(nid);continue;}due=LocalDate.parse(end);}

        if(type.equals("oil")){double estimate=OilBudget.next(data);if(Double.isFinite(estimate))detail+=" · budget estimatif : "+String.format(java.util.Locale.FRANCE,"%.2f",estimate)+" DH (derniers prix saisis)";}
        long days=ChronoUnit.DAYS.between(LocalDate.now(),due);String state=type.equals("oil")?ReminderRules.oilStage(LocalDate.now(),due,km,targetKm,warnKm):ReminderRules.stage(LocalDate.now(),due,kmDue);

        if(state==null){c.getSystemService(NotificationManager.class).cancel(nid);continue;}

        String key="sent-"+type,token=e.getString("id")+":"+due+":"+targetKm+":"+warnKm+":"+state;

        if(token.equals(prefs(c).getString(key,"")))continue;

        String message="km-soon".equals(state)?"Vidange bientôt : il reste "+(targetKm-km)+" km selon le dernier compteur saisi":kmDue?"Échéance kilométrique atteinte":days<0?"Échéance dépassée de "+(-days)+" jour(s)":days==0?"Échéance aujourd’hui":"Échéance dans "+days+" jour(s)";

        notify(c,nid,title+" · AutoCarnet",message+" ("+due+")"+detail);

        prefs(c).edit().putString(key,token).apply();

      }

      String[] services={"distribution","brakes","battery","airfilter","fuelfilter","cabinfilter","rotation","alignment"};

      JSONArray plans=data.optJSONArray("plans");

      for(int s=0;s<services.length;s++){

        JSONObject plan=null;if(plans!=null)for(int i=0;i<plans.length();i++)if(services[s].equals(plans.getJSONObject(i).optString("type")))plan=plans.getJSONObject(i);

        JSONObject last=null;for(int i=0;i<entries.length();i++){JSONObject e=entries.getJSONObject(i);if(services[s].equals(e.optString("type"))&&(last==null||e.getString("date").compareTo(last.getString("date"))>0||(e.getString("date").equals(last.getString("date"))&&e.getInt("km")>=last.getInt("km"))))last=e;}

        int id=200+s;

        if(plan==null||!plan.optBoolean("enabled")||last==null){c.getSystemService(NotificationManager.class).cancel(id);continue;}

        serviceNotice(c,id,services[s],ReportPdf.LABELS.get(services[s]),last,plan.optInt("kmInterval"),plan.optInt("monthsInterval"),km);

      }

      JSONObject front=null,rear=null;

      for(JSONObject e:ReportPdf.entries(data)){if(e.optString("type").equals("tires")){JSONObject tire=e.optJSONObject("tire");String mounted=tire==null?"all":tire.optString("position","all");if(mounted.equals("all")||mounted.equals("front"))front=e;if(mounted.equals("all")||mounted.equals("rear"))rear=e;}else if(e.optString("type").equals("rotation")&&e.optBoolean("rotationSwap")){JSONObject swap=front;front=rear;rear=swap;}}

      for(int pos=0;pos<2;pos++){

        String position=pos==0?"front":"rear";JSONObject last=pos==0?front:rear;

        if(last==null)c.getSystemService(NotificationManager.class).cancel(210+pos);else serviceNotice(c,210+pos,"tires-"+position,"Pneus "+(pos==0?"avant":"arrière"),last,v.getInt("tireInterval"),v.getInt("tireMonths"),km);

      }

      String closingStage=MonthClosing.stage(data,LocalDate.now());
      if(closingStage==null)c.getSystemService(NotificationManager.class).cancel(690);
      else if(!closingStage.equals(prefs(c).getString("month-closing-sent",""))){String lang=c.getSharedPreferences("ui-language",0).getString("value","fr");notify(c,690,MonthClosing.title(lang),MonthClosing.message(closingStage,lang));prefs(c).edit().putString("month-closing-sent",closingStage).apply();}
      JSONObject config=data.optJSONObject("monthlyCheck");boolean enabled=config==null||config.optBoolean("enabled",true);int checkDay=config==null?1:config.optInt("day",1);String month=YearMonth.now().toString();boolean done=false;

      for(int i=0;i<entries.length();i++){JSONObject e=entries.getJSONObject(i);if(!e.optString("type").equals("checkup")||!e.optString("date").startsWith(month))continue;JSONObject checks=e.optJSONObject("checks");boolean complete=checks!=null;for(String item:Arrays.asList("pressure","oilLevel","coolant","brakeFluid","lights","tiresVisual"))if(checks==null||!Arrays.asList("ok","attention").contains(checks.optString(item)))complete=false;if(complete)done=true;}

      if(enabled&&!done&&LocalDate.now().getDayOfMonth()>=checkDay&&!month.equals(prefs(c).getString("check-month",""))){notify(c,300,"AutoCarnet · contrôle mensuel","Relevez le compteur et vérifiez votre checklist : pression, niveaux, éclairage et pneus.");prefs(c).edit().putString("check-month",month).apply();}

      if(!enabled||done)c.getSystemService(NotificationManager.class).cancel(300);

      Set<String> reviewIds=new HashSet<>();
      for(int i=0;i<entries.length();i++){
        JSONObject entry=entries.getJSONObject(i),trace=entry.optJSONObject("trace");if(trace==null)continue;
        String eid=entry.getString("id"),review=trace.optString("reviewDate"),checked=trace.optString("checkedDate");reviewIds.add(eid);int noticeId=800000000+(eid.hashCode()&0x0fffffff);
        if(review.isEmpty()||review.compareTo(LocalDate.now().toString())>0||(!checked.isEmpty()&&checked.compareTo(review)>=0)){c.getSystemService(NotificationManager.class).cancel(noticeId);continue;}
        String token=eid+":"+review,key="review-"+eid;if(token.equals(prefs(c).getString(key,"")))continue;
        notify(c,noticeId,"AutoCarnet · résultat de l’intervention","Faites le point sur l’intervention du "+entry.getString("date")+" : "+trace.optString("component")+". Notez si le problème est résolu, revenu ou encore à surveiller.");prefs(c).edit().putString(key,token).apply();
      }
      for(String eid:prefs(c).getString("review-ids","").split(","))if(!eid.isEmpty()&&!reviewIds.contains(eid))c.getSystemService(NotificationManager.class).cancel(800000000+(eid.hashCode()&0x0fffffff));
      prefs(c).edit().putString("review-ids",String.join(",",reviewIds)).apply();
      JSONArray subscriptions=data.optJSONArray("subscriptions");Set<String> currentSubscriptions=new HashSet<>();

      if(subscriptions!=null)for(int i=0;i<subscriptions.length();i++){

        JSONObject sub=subscriptions.getJSONObject(i);String sid=sub.getString("id");currentSubscriptions.add(sid);int nid=400000000+(sid.hashCode()&0x0fffffff);

        if(!sub.optBoolean("enabled")){c.getSystemService(NotificationManager.class).cancel(nid);continue;}

        LocalDate start=LocalDate.parse(sub.getString("startDate")),due=start;

        for(int offset=0;offset<2400;offset++){due=start.plusMonths(offset);String period=YearMonth.from(due).toString();boolean paid=false;

          for(int j=0;j<entries.length();j++){JSONObject e=entries.getJSONObject(j);if((e.optString("type").equals("subscription")||e.optString("type").equals("parking"))&&sid.equals(e.optString("subscriptionId"))&&period.equals(e.optString("subscriptionPeriod")))paid=true;}

          if(!paid)break;

        }

        
        long days=ChronoUnit.DAYS.between(LocalDate.now(),due);String state=days<=0?"due":days<=7?"week":null;

        if(state==null){c.getSystemService(NotificationManager.class).cancel(nid);continue;}

        String key="subscription-"+sid,token=due+":"+state;if(token.equals(prefs(c).getString(key,"")))continue;

        notify(c,nid,"AutoCarnet · abonnement",sub.getString("title")+" : "+ReportPdf.num(sub.getDouble("amount"))+" DH prévus · échéance "+due+". Confirmez le paiement dans le carnet.");prefs(c).edit().putString(key,token).apply();

      }

      for(String sid:prefs(c).getString("subscription-ids","").split(","))if(!sid.isEmpty()&&!currentSubscriptions.contains(sid))c.getSystemService(NotificationManager.class).cancel(400000000+(sid.hashCode()&0x0fffffff));

      prefs(c).edit().putString("subscription-ids",String.join(",",currentSubscriptions)).apply();

      JSONObject coach=data.optJSONObject("coachProfile");

      if(coach!=null){

        c.getSystemService(NotificationManager.class).cancel(350);

        java.util.List<JSONObject> values=EngineCoach.assessed(data);JSONObject last=values.isEmpty()?null:values.get(values.size()-1);

        if(coach.optBoolean("enabled")&&last!=null&&last.optBoolean("high")){

          String noticeToken=last.getString("id")+":"+last.getString("status")+":"+last.getString("key");

          if(!noticeToken.equals(prefs(c).getString("coach-alert",""))){notify(c,351,"AutoCarnet · gasoil à vérifier",EngineCoach.mode(last.getJSONObject("context").getString("mode"))+" : "+ReportPdf.num(last.getDouble("rate"))+" L/100 km. "+EngineCoach.label(last.getString("status"))+". Vérifiez relevés et conditions ; un diagnostic nécessite un contrôle du véhicule.");prefs(c).edit().putString("coach-alert",noticeToken).apply();}

        }else c.getSystemService(NotificationManager.class).cancel(351);

      }else{c.getSystemService(NotificationManager.class).cancel(350);c.getSystemService(NotificationManager.class).cancel(351);

      }

      JSONArray parts=data.optJSONArray("parts");Set<String> currentParts=new HashSet<>();if(parts!=null)for(int i=0;i<parts.length();i++){JSONObject part=parts.getJSONObject(i);String id=part.getString("id"),end=part.optString("warrantyEnd");currentParts.add(id);int notificationId=10000+(id.hashCode()&0x0fffffff);if(end.isEmpty()){c.getSystemService(NotificationManager.class).cancel(notificationId);continue;}LocalDate due=LocalDate.parse(end);String stage=ReminderRules.stage(LocalDate.now(),due,false);if(stage==null){c.getSystemService(NotificationManager.class).cancel(notificationId);continue;}String token=end+":"+stage,key="part-"+id;if(token.equals(prefs(c).getString(key,"")))continue;notify(c,notificationId,"AutoCarnet · garantie renseignée",part.optString("name")+" : date renseignée au "+end+". Vérifiez les conditions sur la facture.");prefs(c).edit().putString(key,token).apply();}

      String previousParts=prefs(c).getString("parts-ids","");for(String id:previousParts.split(","))if(!id.isEmpty()&&!currentParts.contains(id))c.getSystemService(NotificationManager.class).cancel(10000+(id.hashCode()&0x0fffffff));prefs(c).edit().putString("parts-ids",String.join(",",currentParts)).apply();

    } catch(Exception ignored){}

  }

  static void serviceNotice(Context c,int id,String key,String label,JSONObject last,int intervalKm,int months,int km)throws Exception{

    boolean kmDue=intervalKm>0&&last.optBoolean("hasKm",true)&&km>=last.getInt("km")+intervalKm;

    LocalDate due=months>0?LocalDate.parse(last.getString("date")).plusMonths(months):LocalDate.now().plusYears(100);

    String state=ReminderRules.stage(LocalDate.now(),due,kmDue);if(state==null){c.getSystemService(NotificationManager.class).cancel(id);return;}

    String token=last.getString("id")+":"+last.getString("date")+":"+last.getInt("km")+":"+intervalKm+":"+months+":"+state,pref="sent-service-"+key;if(token.equals(prefs(c).getString(pref,"")))return;

    String message=kmDue?"Échéance kilométrique atteinte : "+(last.getInt("km")+intervalKm)+" km":"Échéance le "+due+" ("+ChronoUnit.DAYS.between(LocalDate.now(),due)+" jour(s))";

    notify(c,id,label+" · AutoCarnet",message);prefs(c).edit().putString(pref,token).apply();

  }

  static final String PARKING_ACTION="ma.autocarnet.PARKING_TIMER";
  static final String ODO_DAILY_ACTION="ma.autocarnet.ODO_DAILY";
  static final String ODO_REPLY_ACTION="ma.autocarnet.ODO_REPLY";
  static final String ODO_COMMUTE_ACTION="ma.autocarnet.ODO_COMMUTE";
  static final String KEY_ODO_REPLY="odo_km_reply";

  static PendingIntent odoDailyPending(Context c){
    return PendingIntent.getBroadcast(c,43,new Intent(c,ReminderReceiver.class).setAction(ODO_DAILY_ACTION),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  }

  static void cancelOdoAlarm(Context c){
    AlarmManager am=c.getSystemService(AlarmManager.class);
    if(am!=null)am.cancel(odoDailyPending(c));
  }

  static void scheduleOdoAlarm(Context c){
    AlarmManager am=c.getSystemService(AlarmManager.class);if(am==null)return;
    am.cancel(odoDailyPending(c));
    if(!prefs(c).getBoolean("enabled",false))return;
    String mode=prefs(c).getString("odo_mode","smart3");
    boolean digest=prefs(c).getBoolean("weekly_digest",true);
    if("off".equals(mode)&&!digest)return;
    int hour=Math.max(0,Math.min(23,prefs(c).getInt("odo_hour",20)));
    int min=Math.max(0,Math.min(59,prefs(c).getInt("odo_min",0)));
    Calendar next=Calendar.getInstance();
    next.set(Calendar.HOUR_OF_DAY,hour);next.set(Calendar.MINUTE,min);next.set(Calendar.SECOND,0);next.set(Calendar.MILLISECOND,0);
    if(next.getTimeInMillis()<=System.currentTimeMillis()+5000L)next.add(Calendar.DATE,1);
    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next.getTimeInMillis(),odoDailyPending(c));
  }

  private static int[] extractLatestKmAndCommute(JSONObject data){
    int latestKm=0,commuteKm=0;
    try{
      JSONObject v=data.optJSONObject("vehicle");
      if(v!=null)latestKm=v.optInt("baselineKm",0);
      JSONArray entries=data.optJSONArray("entries");
      TreeMap<String,Integer> byDate=new TreeMap<>();
      if(v!=null&&v.optInt("baselineKm",0)>0&&!v.optString("baselineDate","").isEmpty())byDate.put(v.optString("baselineDate"),v.optInt("baselineKm",0));
      if(entries!=null)for(int i=0;i<entries.length();i++){
        JSONObject e=entries.optJSONObject(i);if(e==null||!e.optBoolean("hasKm",true))continue;
        int km=e.optInt("km",0);if(km<=0)continue;
        if(km>latestKm)latestKm=km;
        String dt=e.optString("date","");if(!dt.isEmpty())byDate.put(dt,Math.max(byDate.getOrDefault(dt,0),km));
      }
      JSONArray comms=data.optJSONArray("commutes");
      if(comms!=null&&comms.length()>0){
        commuteKm=comms.getJSONObject(0).optInt("km",0);
      }else if(byDate.size()>=2){
        List<Double> rates=new ArrayList<>();
        String prevD=null;int prevK=0;
        for(Map.Entry<String,Integer> en:byDate.entrySet()){
          if(prevD!=null&&en.getValue()>prevK){
            long sp=Math.max(1,ChronoUnit.DAYS.between(LocalDate.parse(prevD),LocalDate.parse(en.getKey())));
            double r=(en.getValue()-prevK)/(double)sp;
            if(r>0&&r<=120)rates.add(r);
          }
          prevD=en.getKey();prevK=en.getValue();
        }
        if(!rates.isEmpty()){Collections.sort(rates);commuteKm=(int)Math.round(rates.get(rates.size()/2));}
      }
    }catch(Exception ignored){}
    return new int[]{latestKm,commuteKm};
  }

  static void notifyInteractiveOdometer(Context c,JSONObject data,int latestKm,String latestDate,boolean isTest){
    if(!allowed(c))return;
    String lang=c.getSharedPreferences("ui-language",0).getString("value","fr");
    boolean locked=AppLock.enabled(c);
    int icon=c.getResources().getIdentifier("ic_notification","drawable",c.getPackageName());
    int ic=icon!=0?icon:android.R.drawable.ic_popup_reminder;
    Intent open=new Intent(c,MainActivity.class).putExtra("widget_action","reading").setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent contentPi=PendingIntent.getActivity(c,352,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);

    String title=lang.equals("ar")?"🧭 AutoCarnet · عداد اليوم":lang.equals("en")?"🧭 AutoCarnet · Daily Odometer":"🧭 AutoCarnet · Relevé compteur";
    String text;
    if(locked){
      text=lang.equals("ar")?"سجّل عداد اليوم مباشرة من هنا أو افتح التطبيق.":lang.equals("en")?"Log today’s odometer directly here or open the app.":"Notez votre compteur directement ici ou ouvrez l’application.";
    }else{
      String kmPart=latestKm>0?(latestKm+" km"):"—";
      text=lang.equals("ar")?("آخر قراءة: "+kmPart+" — ردّ بالرقم الجديد مباشرة هنا بلا ما تحل التطبيق!")
        :lang.equals("en")?("Last reading: "+kmPart+" — reply directly with today’s km without opening the app!")
        :("Dernier relevé : "+kmPart+" — répondez directement avec le nouveau km sans ouvrir l’app !");
    }
    Notification.Builder b=new Notification.Builder(c,CHANNEL)
      .setSmallIcon(ic).setContentTitle(title).setContentText(text)
      .setStyle(new Notification.BigTextStyle().bigText(text))
      .setContentIntent(contentPi).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE);

    // Action 1: Android Direct Reply (RemoteInput) to type exact km straight from notification shade!
    String replyLabel=lang.equals("ar")?"✏️ إدخال الرقم":lang.equals("en")?"✏️ Enter km":"✏️ Saisir km";
    String replyHint=locked?(lang.equals("ar")?"رقم العداد الجديد":"New odometer km"):(latestKm>0?String.valueOf(latestKm+30):"66500");
    RemoteInput ri=new RemoteInput.Builder(KEY_ODO_REPLY).setLabel(replyHint).build();
    int mutFlag=Build.VERSION.SDK_INT>=31?(PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_MUTABLE):PendingIntent.FLAG_UPDATE_CURRENT;
    Intent replyIntent=new Intent(c,ReminderReceiver.class).setAction(ODO_REPLY_ACTION);
    PendingIntent replyPi=PendingIntent.getBroadcast(c,353,replyIntent,mutFlag);
    b.addAction(new Notification.Action.Builder(ic,replyLabel,replyPi).addRemoteInput(ri).build());

    // Action 2: 1-Tap learned/saved commute (+XX km) when unlocked and commute is known!
    if(!locked&&data!=null&&latestKm>0){
      int[] info=extractLatestKmAndCommute(data);
      int delta=info[1];
      if(delta>=5&&delta<=300){
        String commTitle=lang.equals("ar")?("🏙️ +"+delta+" كم"):("🏙️ +"+delta+" km");
        try{
          JSONArray comms=data.optJSONArray("commutes");
          if(comms!=null&&comms.length()>0){
            String nm=comms.getJSONObject(0).optString("title","");
            if(!nm.isEmpty())commTitle=(nm.length()>14?nm.substring(0,14):nm)+" +"+delta+" km";
          }
        }catch(Exception ignored){}
        Intent commIntent=new Intent(c,ReminderReceiver.class).setAction(ODO_COMMUTE_ACTION).putExtra("delta",delta).putExtra("label",commTitle);
        PendingIntent commPi=PendingIntent.getBroadcast(c,354,commIntent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        b.addAction(new Notification.Action.Builder(ic,commTitle,commPi).build());
      }
    }
    c.getSystemService(NotificationManager.class).notify(352,b.build());
  }

  static void testInteractiveOdometer(Context c){
    if(!allowed(c))return;
    try{
      String raw=Store.load(c);
      JSONObject data=raw.isEmpty()?null:new JSONObject(raw);
      int[] info=data!=null?extractLatestKmAndCommute(data):new int[]{0,0};
      notifyInteractiveOdometer(c,data,info[0],"",true);
    }catch(Exception e){
      notifyInteractiveOdometer(c,null,0,"",true);
    }
  }

  private static void saveOdometerFromNotification(Context c,int newKm,String note){
    String lang=c.getSharedPreferences("ui-language",0).getString("value","fr");
    try{
      String raw=Store.load(c);if(raw.isEmpty())return;
      JSONObject data=new JSONObject(raw);
      int[] info=extractLatestKmAndCommute(data);
      int prevKm=info[0];
      if(newKm<=0||newKm>9999999||(prevKm>0&&newKm<prevKm)){
        String err=lang.equals("ar")?("الرقم خاصو يكون أكبر من "+prevKm+" km"):("Le compteur doit être ≥ "+prevKm+" km.");
        notify(c,352,"AutoCarnet",err);return;
      }
      JSONObject entry=new JSONObject()
        .put("id",UUID.randomUUID().toString())
        .put("type","reading")
        .put("date",LocalDate.now().toString())
        .put("km",newKm)
        .put("hasKm",true)
        .put("cost",0)
        .put("note",note==null?"":note)
        .put("photos",new JSONArray());
      data.getJSONArray("entries").put(entry);
      Store.save(c,data.toString());
      CarWidget.update(c);
      AutoBackupJob.schedule(c,true);
      int diff=prevKm>0?(newKm-prevKm):0;
      String okTitle=lang.equals("ar")?"✅ تم تسجيل العداد":lang.equals("en")?"✅ Odometer saved":"✅ Compteur enregistré";
      String okMsg=newKm+" km"+(diff>0?" (+"+diff+" km)":"")+(lang.equals("ar")?" · كلشي محيّن!":" · Carnet à jour !");
      notify(c,352,okTitle,okMsg);
      prefs(c).edit().putString("odometer-last-notice",LocalDate.now().toString()).apply();
    }catch(Exception ignored){}
  }

  private static void checkSundayDigest(Context c,JSONObject data){
    if(!prefs(c).getBoolean("weekly_digest",true))return;
    LocalDate today=LocalDate.now();
    if(today.getDayOfWeek()!=DayOfWeek.SUNDAY)return;
    String weekKey=today.toString();
    if(weekKey.equals(prefs(c).getString("digest-sent","")))return;
    try{
      String start=today.minusDays(6).toString();
      JSONObject v=data.getJSONObject("vehicle");JSONArray entries=data.getJSONArray("entries");
      long baseKm=v.optLong("baselineKm",0),weekStartKm=0,maxKm=baseKm;
      if(baseKm>0&&v.optString("baselineDate","").compareTo(start)<=0)weekStartKm=baseKm;
      double weekFuel=0;
      for(int i=0;i<entries.length();i++){
        JSONObject e=entries.getJSONObject(i);String dt=e.optString("date","");
        if(e.optBoolean("hasKm",true)){long k=e.optLong("km",0);if(k>maxKm)maxKm=k;if(k>0&&dt.compareTo(start)<=0&&k>weekStartKm)weekStartKm=k;}
        if("fuel".equals(e.optString("type"))&&dt.compareTo(start)>=0&&dt.compareTo(today.toString())<=0)weekFuel+=e.optDouble("cost",0);
      }
      long wkKm=(weekStartKm>0&&maxKm>weekStartKm)?(maxKm-weekStartKm):0;
      long oilRem=-1;
      long lastOilKm=0;
      for(int i=0;i<entries.length();i++){JSONObject e=entries.getJSONObject(i);if("oil".equals(e.optString("type"))&&e.optLong("km",0)>lastOilKm)lastOilKm=e.optLong("km",0);}
      if(lastOilKm==0){JSONArray h=data.optJSONArray("historicalRecords");if(h!=null)for(int i=0;i<h.length();i++){JSONObject e=h.optJSONObject(i);if(e!=null&&"oil".equals(e.optString("type"))&&e.optLong("km",0)>lastOilKm)lastOilKm=e.optLong("km",0);}}
      if(lastOilKm>0&&maxKm>0)oilRem=Math.max(0,lastOilKm+v.optLong("oilInterval",10000)-maxKm);
      String lang=c.getSharedPreferences("ui-language",0).getString("value","fr");
      String title=lang.equals("ar")?"🗓️ حصيلة الأسبوع · AutoCarnet":lang.equals("en")?"🗓️ Weekly Summary · AutoCarnet":"🗓️ Bilan de la semaine · AutoCarnet";
      String body=lang.equals("ar")
        ?("هاد الأسبوع: "+wkKm+" km · "+Math.round(weekFuel)+" DH مازوط"+(oilRem>=0?" · باقي للفيدانج "+oilRem+" km":""))
        :lang.equals("en")
          ?("This week: "+wkKm+" km · "+Math.round(weekFuel)+" DH fuel"+(oilRem>=0?" · Oil change in "+oilRem+" km":""))
          :("Cette semaine : "+wkKm+" km · "+Math.round(weekFuel)+" DH carburant"+(oilRem>=0?" · Vidange dans "+oilRem+" km":""));
      notify(c,355,title,body);
      prefs(c).edit().putString("digest-sent",weekKey).apply();
    }catch(Exception ignored){}
  }

  private static void checkLowFuelAlert(Context c,JSONObject data,JSONObject v,JSONArray entries){
    if(!prefs(c).getBoolean("low_fuel_alert",true))return;
    try{
      // Real chronological tank estimate (only if real full-to-full consumption exists)
      List<JSONObject> fuels=new ArrayList<>();
      long maxKm=v.optLong("baselineKm",0);
      for(int i=0;i<entries.length();i++){
        JSONObject e=entries.getJSONObject(i);
        if(e.optBoolean("hasKm",true))maxKm=Math.max(maxKm,e.optLong("km",0));
        if("fuel".equals(e.optString("type"))&&e.optBoolean("hasKm",true)&&e.optLong("km",0)>0&&e.optDouble("liters",0)>0)fuels.add(e);
      }
      fuels.sort((a,b)->{int d=a.optString("date").compareTo(b.optString("date"));return d!=0?d:Long.compare(a.optLong("km"),b.optLong("km"));});
      // Compute real full-to-full consumption
      double cycKm=0,cycL=0;long prevFullKm=-1;double accL=0;double maxFullL=0;int lastFullIdx=-1;
      for(int i=0;i<fuels.size();i++){
        JSONObject f=fuels.get(i);double l=f.optDouble("liters",0);long k=f.optLong("km",0);
        if(f.optBoolean("full",false)){
          if(l>maxFullL)maxFullL=l;
          if(prevFullKm>0&&k>prevFullKm){cycKm+=(k-prevFullKm);cycL+=(accL+l);}
          prevFullKm=k;accL=0;lastFullIdx=i;
        }else if(prevFullKm>0){accL+=l;}
      }
      if(cycKm<=0||cycL<=0||lastFullIdx<0)return;
      double cons=(cycL/cycKm)*100.0;
      double tankCap=Math.max(50.0,Math.min(90.0,Math.ceil(maxFullL)));
      double level=tankCap;long prevK=fuels.get(lastFullIdx).optLong("km",0);
      for(int i=lastFullIdx+1;i<fuels.size();i++){
        JSONObject f=fuels.get(i);long k=f.optLong("km",0);
        level=Math.max(2.0,level-(Math.max(0,k-prevK)*cons/100.0));
        level=Math.min(tankCap,level+f.optDouble("liters",0));
        prevK=k;
      }
      double left=Math.max(0.0,Math.min(tankCap,level-(Math.max(0,maxKm-prevK)*cons/100.0)));
      int pct=(int)Math.round((left/tankCap)*100.0);
      String refId=fuels.get(fuels.size()-1).optString("id","");
      if(pct>20){c.getSystemService(NotificationManager.class).cancel(356);return;}
      if(refId.equals(prefs(c).getString("low-fuel-ref","")))return;
      int range=(int)Math.round((left/cons)*100.0);
      String lang=c.getSharedPreferences("ui-language",0).getString("value","fr");
      String title=lang.equals("ar")?("⛽ الريزيرفوار قريب يسالي (~"+pct+"%)"):lang.equals("en")?("⛽ Low Fuel Estimate (~"+pct+"%)"):("⛽ Réservoir bas estimé (~"+pct+"%)");
      String msg=lang.equals("ar")?("باقي تقريباً "+range+" km (حوالي "+Math.round(left)+" لتر) حسب استهلاكك الحقيقي.")
        :lang.equals("en")?("About "+range+" km remaining (~"+Math.round(left)+" L) based on your real consumption.")
        :("Environ "+range+" km restants (~"+Math.round(left)+" L) selon votre consommation réelle.");
      notify(c,356,title,msg);
      prefs(c).edit().putString("low-fuel-ref",refId).apply();
    }catch(Exception ignored){}
  }

  private static void handleCustomOdoAlarm(Context c){
    if(!prefs(c).getBoolean("enabled",false)||!allowed(c)){scheduleOdoAlarm(c);return;}
    try{
      String raw=Store.load(c);if(raw.isEmpty()){scheduleOdoAlarm(c);return;}
      JSONObject data=new JSONObject(raw);
      checkSundayDigest(c,data);
      String mode=prefs(c).getString("odo_mode","smart3");
      if(!"daily".equals(mode)){scheduleOdoAlarm(c);return;}
      String today=LocalDate.now().toString();
      JSONArray entries=data.getJSONArray("entries");
      boolean loggedToday=false;
      for(int i=0;i<entries.length();i++){
        JSONObject e=entries.getJSONObject(i);
        if(e.optBoolean("hasKm",true)&&e.optInt("km",0)>0&&today.equals(e.optString("date"))){loggedToday=true;break;}
      }
      if(!loggedToday){
        int[] info=extractLatestKmAndCommute(data);
        notifyInteractiveOdometer(c,data,info[0],"",false);
        prefs(c).edit().putString("odometer-last-notice",today).apply();
      }
    }catch(Exception ignored){}
    scheduleOdoAlarm(c);
  }

  static void scheduleParkingTimer(Context c,long expiresAtMillis,String label){
    cancelParkingTimer(c);
    AlarmManager am=c.getSystemService(AlarmManager.class);if(am==null)return;
    long now=System.currentTimeMillis();if(expiresAtMillis<=now)return;
    String safeLabel=label==null?"":label.length()>80?label.substring(0,80):label;
    long warnAt=expiresAtMillis-600000L;
    if(warnAt>now+30000L){
      Intent warn=new Intent(c,ReminderReceiver.class).setAction(PARKING_ACTION).putExtra("stage","warn").putExtra("label",safeLabel);
      am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,warnAt,PendingIntent.getBroadcast(c,41,warn,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
    }
    Intent end=new Intent(c,ReminderReceiver.class).setAction(PARKING_ACTION).putExtra("stage","end").putExtra("label",safeLabel);
    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,expiresAtMillis,PendingIntent.getBroadcast(c,42,end,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
  }
  static void cancelParkingTimer(Context c){
    AlarmManager am=c.getSystemService(AlarmManager.class);if(am==null)return;
    am.cancel(PendingIntent.getBroadcast(c,41,new Intent(c,ReminderReceiver.class).setAction(PARKING_ACTION),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
    am.cancel(PendingIntent.getBroadcast(c,42,new Intent(c,ReminderReceiver.class).setAction(PARKING_ACTION),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
  }
  @Override public void onReceive(Context c,Intent intent){
    String action=intent!=null?intent.getAction():null;
    if(PARKING_ACTION.equals(action)){
      String stage=intent.getStringExtra("stage"),lbl=intent.getStringExtra("label");
      String suffix=(lbl!=null&&!lbl.isEmpty())?" ("+lbl+")":"";
      if("warn".equals(stage))notify(c,410,"Parking · 10 min restantes","Votre ticket de stationnement expire dans 10 minutes"+suffix+".");
      else notify(c,411,"Parking · Temps expiré !","Votre durée de stationnement est terminée"+suffix+". Vérifiez votre véhicule.");
      return;
    }
    if(ODO_DAILY_ACTION.equals(action)){
      handleCustomOdoAlarm(c);
      return;
    }
    if(ODO_REPLY_ACTION.equals(action)){
      android.os.Bundle results=RemoteInput.getResultsFromIntent(intent);
      if(results!=null){
        CharSequence seq=results.getCharSequence(KEY_ODO_REPLY);
        if(seq!=null){
          String digits=seq.toString().replaceAll("[^0-9]","");
          if(!digits.isEmpty()){
            try{saveOdometerFromNotification(c,Integer.parseInt(digits),"");}catch(Exception ignored){}
          }
        }
      }
      return;
    }
    if(ODO_COMMUTE_ACTION.equals(action)){
      int delta=intent.getIntExtra("delta",0);
      String lbl=intent.getStringExtra("label");
      if(delta>0){
        try{
          String raw=Store.load(c);
          if(!raw.isEmpty()){
            int[] info=extractLatestKmAndCommute(new JSONObject(raw));
            if(info[0]>0)saveOdometerFromNotification(c,info[0]+delta,"Trajet habituel · "+(lbl!=null?lbl:""));
          }
        }catch(Exception ignored){}
      }
      return;
    }
    check(c);schedule(c);AutoBackupJob.schedule(c,false);
  }

}

