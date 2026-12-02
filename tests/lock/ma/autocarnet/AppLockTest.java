package ma.autocarnet;
import android.app.*;import android.os.*;import android.view.*;import android.widget.*;import android.hardware.biometrics.*;
public class AppLockTest {
 static int checks=0;static void check(boolean value){checks++;if(!value)throw new AssertionError("Verrouillage contrôle "+checks);}
 static class Fixture {Activity a=new Activity();View web=new View();int callbacks=0;AppLock lock;Fixture(boolean enabled){a.getSharedPreferences("security",0).edit().putBoolean("enabled",enabled).commit();lock=new AppLock(a,new FrameLayout(a),web,()->callbacks++,null);}}
 static void success(){BiometricPrompt.last.callback.onAuthenticationSucceeded(new BiometricPrompt.AuthenticationResult());}
 public static void main(String[] args){
  Build.VERSION.SDK_INT=30;Fixture f=new Fixture(true);check(!f.lock.canAccess());check(f.web.visibility==View.INVISIBLE);check((f.a.window.flags&WindowManager.LayoutParams.FLAG_SECURE)!=0);f.lock.result(AppLock.REQUEST,Activity.RESULT_OK);check(!f.lock.canAccess());
  f.lock.resume();success();check(f.lock.canAccess());check(f.callbacks==1);f.lock.stop();check(!f.lock.canAccess());f.lock.resume();BiometricPrompt old=BiometricPrompt.last;f.lock.stop();old.callback.onAuthenticationSucceeded(new BiometricPrompt.AuthenticationResult());check(!f.lock.canAccess());check(old.cancellation.cancelled);
  f.lock.resume();success();f.lock.configure(false);check(AppLock.enabled(f.a));BiometricPrompt.last.callback.onAuthenticationError(10,"Annulé");check(!f.lock.canAccess());check(AppLock.enabled(f.a));f.lock.authenticate("unlock");success();f.lock.configure(false);success();check(!AppLock.enabled(f.a));check(f.lock.canAccess());check((f.a.window.flags&WindowManager.LayoutParams.FLAG_SECURE)==0);
  Fixture e=new Fixture(false);e.lock.configure(true);check(!AppLock.enabled(e.a));BiometricPrompt.last.callback.onAuthenticationError(10,"Annulé");check(!AppLock.enabled(e.a));e.lock.configure(true);success();check(AppLock.enabled(e.a));e.lock.lockNow();check(!e.lock.canAccess());success();check(e.lock.canAccess());
  Build.VERSION.SDK_INT=26;Fixture legacy=new Fixture(true);legacy.lock.resume();check(legacy.a.lastRequest==AppLock.REQUEST);legacy.lock.stop();check(!legacy.lock.canAccess());legacy.lock.result(AppLock.REQUEST,Activity.RESULT_CANCELED);int launches=legacy.a.launches;legacy.lock.resume();check(legacy.a.launches==launches);legacy.lock.authenticate("unlock");legacy.lock.result(AppLock.REQUEST,Activity.RESULT_OK);check(legacy.lock.canAccess());
  Build.VERSION.SDK_INT=28;Fixture fallback=new Fixture(true);fallback.lock.resume();BiometricPrompt.last.negative.onClick(null,0);check(fallback.a.lastRequest==AppLock.REQUEST);Bundle state=new Bundle();fallback.lock.saveState(state);AppLock recreated=new AppLock(fallback.a,new FrameLayout(fallback.a),new View(),()->{},state);recreated.result(AppLock.REQUEST,Activity.RESULT_OK);check(recreated.canAccess());
  Fixture missing=new Fixture(true);missing.a.keyguard.secure=false;missing.lock.resume();check(!missing.lock.canAccess());check(missing.a.launches==0);missing.lock.authenticate("unlock");check(missing.a.launches==1);check(!missing.lock.canAccess());
  System.out.println(checks+" contrôles du contrôleur de production réussis : biométrie simulée, PIN, annulation, relock, callbacks tardifs, recréation et absence de code (adaptateurs Android JVM).");
 }
}
