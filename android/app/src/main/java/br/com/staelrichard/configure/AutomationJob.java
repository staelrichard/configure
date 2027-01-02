package br.com.staelrichard.configure;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
final class AutomationJob {
    static JSONObject pending;
    static boolean valid(JSONObject p) {
        if (p == null) return false;
        boolean wanOnly=p.optBoolean("wanOnly",false);
        if(!p.optBoolean("saveDefault",false))return false;
        if(wanOnly&&(!p.optBoolean("resumeAfterLogin",false)||p.optBoolean("resumeAfterWan",false)||p.optBoolean("resumeAfterCore",false)||p.optBoolean("deleteOriginal",false)||p.optBoolean("remoteLab",false)||p.optBoolean("maxprintResumeWan",false)))return false;
        if(!wanOnly&&!p.optBoolean("remoteLab",false))return false;
        JSONObject profile=p.optJSONObject("modelUpdate");
        if(profile==null||profile.length()!=5||profile.optInt("schema")!=1||!profile.optString("model").equals(p.optString("modelKey"))||profile.optInt("revision")<1||profile.optInt("revision")>999999||!java.util.Arrays.asList("vsol-original","global-selector-preserve").contains(profile.optString("wifiPolicy"))||!java.util.Arrays.asList("named-apply","unique-apply","voip-internet").contains(profile.optString("wanPolicy"))||("vsol-323h".equals(p.optString("modelKey"))!="voip-internet".equals(profile.optString("wanPolicy"))))return false;
        boolean earlyWan=p.optBoolean("maxprintResumeWan",false);
        if(earlyWan&&(!DeviceProfile.passwordAtEnd(p.optString("modelKey"))||p.optBoolean("resumeAfterLogin",false)||!p.optBoolean("resumeAfterWan",false)||p.optBoolean("resumeAfterCore",false)||p.optBoolean("deleteOriginal",false)))return false;
        if((p.optBoolean("resumeAfterWan",false)&&!p.optBoolean("resumeAfterLogin",false)&&!earlyWan)||(p.optBoolean("resumeAfterCore",false)&&(!p.optBoolean("resumeAfterWan",false)||!p.optBoolean("resumeAfterLogin",false))))return false;
        String vlan=p.optString("vlan"), ssid=p.optString("ssid"), wifi=p.optString("wifiPassword");
        try {
            DeviceProfile.startIp(p);
            if (!vlan.matches("[0-9]{1,4}") || Integer.parseInt(vlan)<1 || Integer.parseInt(vlan)>4094) return false;
            if (!wanOnly&&(ssid.trim().isEmpty() || ssid.getBytes(StandardCharsets.UTF_8).length>27 || wifi.length()<8 || wifi.length()>63)) return false;
            for(String k:new String[]{"admin","adminPassword","newPassword","pppoeUser","pppoePassword"}) {
                String v=p.optString(k); if(v.trim().isEmpty() || v.length()>128 || v.indexOf('\n')>=0 || v.indexOf('\r')>=0) return false;
            }
            String n=p.optString("newPassword");
            if(DeviceProfile.passwordAtEnd(p.optString("modelKey"))&&!p.optBoolean("resumeAfterLogin",false)){
                if(n.length()<6||n.length()>16)return false;
                int classes=(n.matches("(?s).*[a-z].*")?1:0)+(n.matches("(?s).*[A-Z].*")?1:0)+(n.matches("(?s).*[0-9].*")?1:0)+(n.matches("(?s).*[^a-zA-Z0-9].*")?1:0);
                return classes>=2&&!n.equals(p.optString("adminPassword"));
            }
            return p.optBoolean("resumeAfterLogin",false) ? n.equals(p.optString("adminPassword")) : n.length()>=8 && !n.equals(p.optString("adminPassword"));
        } catch(Exception e){return false;}
    }
    static synchronized boolean put(JSONObject p){if(pending!=null||!valid(p))return false;pending=p;return true;}
    static synchronized JSONObject take(){JSONObject p=pending;pending=null;return p;}
}
