package br.com.staelrichard.configure;
import org.json.JSONObject;
final class DeviceProfile {
    static final String ORIGINAL="vsol-2802";
    static final String[] KEYS={ORIGINAL,"vsol-323h","maxprint-1200gm-fxs"};
    static boolean known(String key){for(String k:KEYS)if(k.equals(key))return true;return false;}
    static boolean passwordAtEnd(String key){return "maxprint-1200gm-fxs".equals(key);}
    static String factoryIp(String key){
        if(!known(key))throw new IllegalArgumentException("model");
        return "maxprint-1200gm-fxs".equals(key)?"192.168.10.1":"192.168.1.1";
    }
    static String factoryPassword(String key){
        if(!known(key))throw new IllegalArgumentException("model");
        return "maxprint-1200gm-fxs".equals(key)?"admintelecom":"stdONU101";
    }
    static String startIp(JSONObject p){
        String key=p.optString("modelKey");
        String factory=factoryIp(key);
        if(!factory.equals(p.optString("factoryIp")))throw new IllegalArgumentException("address");
        if(p.optBoolean("wanOnly",false)&&!java.util.Arrays.asList("configured","factory").contains(p.optString("wanAddress")))throw new IllegalArgumentException("address");
        return p.optBoolean("resumeAfterCore",false)||(p.optBoolean("wanOnly",false)&&"configured".equals(p.optString("wanAddress")))?"192.168.200.254":factory;
    }
}
