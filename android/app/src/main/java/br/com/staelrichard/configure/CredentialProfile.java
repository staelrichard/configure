package br.com.staelrichard.configure;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** One device-local profile. Its secrets are not exposed to the WebView or report. */
final class CredentialProfile {
    private static final String ALIAS="configure.vsol.profile.v1";
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("configure_profile_private",Context.MODE_PRIVATE);}
    static boolean exists(Context c){return prefs(c).contains("cipher")&&prefs(c).contains("iv");}
    private static SecretKey key(boolean create)throws Exception{
        KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);
        if(ks.containsAlias(ALIAS))return (SecretKey)ks.getKey(ALIAS,null);
        if(!create)throw new IllegalStateException("profile");
        KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
        gen.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
          .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
          .setKeySize(256).build());return gen.generateKey();
    }
    private static JSONObject read(Context c)throws Exception{
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,key(false),new GCMParameterSpec(128,Base64.decode(prefs(c).getString("iv",""),Base64.NO_WRAP)));
        return new JSONObject(new String(cipher.doFinal(Base64.decode(prefs(c).getString("cipher",""),Base64.NO_WRAP)),StandardCharsets.UTF_8));
    }
    static void hydrate(Context c,JSONObject p)throws Exception{
        JSONObject saved=read(c);boolean resume=p.optBoolean("resumeAfterLogin",false);
        p.put("admin",saved.getString("admin"));
        p.put("adminPassword",saved.getString(resume?"current":"factory"));
        p.put("newPassword",saved.getString("current"));
    }
    static void remember(Context c,JSONObject p)throws Exception{
        JSONObject saved=new JSONObject();
        saved.put("admin",p.getString("admin"));
        String factory=p.optBoolean("resumeAfterLogin",false)?"stdONU101":p.getString("adminPassword");
        if(p.optBoolean("resumeAfterLogin",false)&&exists(c))try{factory=read(c).getString("factory");}catch(Exception ignored){}
        saved.put("factory",factory);saved.put("current",p.getString("newPassword"));
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key(true));
        byte[] encrypted=cipher.doFinal(saved.toString().getBytes(StandardCharsets.UTF_8));
        if(!prefs(c).edit().putString("iv",Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP)).putString("cipher",Base64.encodeToString(encrypted,Base64.NO_WRAP)).commit())throw new IllegalStateException("storage");
    }
    static void clear(Context c)throws Exception{
        prefs(c).edit().clear().commit();KeyStore ks=KeyStore.getInstance("AndroidKeyStore");ks.load(null);if(ks.containsAlias(ALIAS))ks.deleteEntry(ALIAS);
    }
}
