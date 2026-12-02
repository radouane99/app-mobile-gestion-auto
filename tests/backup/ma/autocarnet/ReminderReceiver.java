package ma.autocarnet;import android.content.*;
public class ReminderReceiver {static SharedPreferences prefs(Context c){return c.getSharedPreferences("reminders",0);}static void notify(Context c,int id,String title,String text){}}
