package android.app.job;
import android.content.ComponentName;
public class JobInfo {public int id;public static class Builder {private final JobInfo info=new JobInfo();public Builder(int id,ComponentName name){info.id=id;}public Builder setPeriodic(long ms){return this;}public Builder setPersisted(boolean v){return this;}public Builder setMinimumLatency(long ms){return this;}public Builder setOverrideDeadline(long ms){return this;}public JobInfo build(){return info;}}}
