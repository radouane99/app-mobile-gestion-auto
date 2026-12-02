package android.hardware.biometrics;
import android.content.*;import android.os.CancellationSignal;
public class BiometricPrompt {
 public static final int BIOMETRIC_ERROR_HW_UNAVAILABLE=1,BIOMETRIC_ERROR_NO_BIOMETRICS=11,BIOMETRIC_ERROR_HW_NOT_PRESENT=12,BIOMETRIC_ERROR_LOCKOUT=7,BIOMETRIC_ERROR_LOCKOUT_PERMANENT=9;
 public static BiometricPrompt last;public AuthenticationCallback callback;public CancellationSignal cancellation;public DialogInterface.OnClickListener negative;
 public static class AuthenticationResult {}
 public static class AuthenticationCallback {public void onAuthenticationSucceeded(AuthenticationResult r){}public void onAuthenticationError(int c,CharSequence text){}}
 public static class Builder {private final BiometricPrompt prompt=new BiometricPrompt();public Builder(Context c){}public Builder setTitle(String t){return this;}public Builder setSubtitle(String t){return this;}public Builder setAllowedAuthenticators(int flags){return this;}public Builder setNegativeButton(String t,java.util.concurrent.Executor ex,DialogInterface.OnClickListener listener){prompt.negative=listener;return this;}public BiometricPrompt build(){return prompt;}}
 public void authenticate(CancellationSignal c,java.util.concurrent.Executor e,AuthenticationCallback cb){last=this;callback=cb;cancellation=c;}
}
