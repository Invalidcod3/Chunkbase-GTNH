package gnu.trove.map.hash;
import java.util.HashMap;
public class TLongByteHashMap {
 private final HashMap<Long,Byte> map=new HashMap<>();
 public byte get(long key){return map.getOrDefault(key,(byte)0);}
 public byte put(long key,byte value){Byte previous=map.put(key,value);return previous==null?0:previous;}
 public boolean containsKey(long key){return map.containsKey(key);}
 public int size(){return map.size();}
 public void clear(){map.clear();}
}
