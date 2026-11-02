package gnu.trove.map.hash;
import java.util.HashMap;
public class TLongObjectHashMap<V> {
 private final HashMap<Long,V> map=new HashMap<>();
 public V get(long key){return map.getOrDefault(key,null);}
 public V put(long key,V value){return map.put(key,value);}
 public boolean containsKey(long key){return map.containsKey(key);}
 public int size(){return map.size();}
 public void clear(){map.clear();}
}
