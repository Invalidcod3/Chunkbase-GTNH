package gnu.trove.map.hash;
import java.util.HashMap;
public class TLongFloatHashMap {
 private final HashMap<Long,Float> map=new HashMap<>();
 public float get(long key){return map.getOrDefault(key,0f);}
 public float put(long key,float value){Float previous=map.put(key,value);return previous==null?0:previous;}
 public boolean containsKey(long key){return map.containsKey(key);}
 public int size(){return map.size();}
 public void clear(){map.clear();}
}
