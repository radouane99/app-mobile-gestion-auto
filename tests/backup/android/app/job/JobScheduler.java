package android.app.job;import java.util.*;
public class JobScheduler {private final Map<Integer,JobInfo> jobs=new HashMap<>();public void cancel(int id){jobs.remove(id);}public JobInfo getPendingJob(int id){return jobs.get(id);}public int schedule(JobInfo info){jobs.put(info.id,info);return 1;}}
