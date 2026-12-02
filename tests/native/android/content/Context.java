package android.content;
import java.io.File;
public class Context {private final File root;public Context(File f){root=f;root.mkdirs();}public File getFilesDir(){return root;}}
