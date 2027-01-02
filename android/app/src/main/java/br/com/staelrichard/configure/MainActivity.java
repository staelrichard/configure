package br.com.staelrichard.configure;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String ENTRY = ORIGIN + "/assets/index.html";
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final AtomicBoolean busy = new AtomicBoolean(false);
    private WebView web;
    private interface Reply { void postMessage(String message); }
    private Reply automationReply, profileFileReply;
    private String profileFileId;
    private boolean legacyBridge;
    private String automationId;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        // Screenshots enabled in the local app; sensitive native session is protected separately.
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        web = new WebView(this);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
        web.getSettings().setSupportMultipleWindows(false);
        WebView.setWebContentsDebuggingEnabled(false);
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        legacyBridge = !WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER);
        // Fallback only in the packaged, CSP-restricted WebView; never added to the ONT WebView.
        if (legacyBridge) web.addJavascriptInterface(new LegacyBridge(), "ConfigureLegacy");
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v,String url) {
                if(!ENTRY.equals(url)||!ENTRY.equals(v.getUrl()))return;
                if(legacyBridge)v.evaluateJavascript("if(!window.ConfigureNative){window.ConfigureNative={onmessage:null,postMessage:function(s){ConfigureLegacy.postMessage(s)}}}window.dispatchEvent(new Event('configure-native-ready'));",null);
                else v.evaluateJavascript("window.dispatchEvent(new Event('configure-native-ready'));",null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return !request.isForMainFrame() || !ENTRY.equals(request.getUrl().toString());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return !ENTRY.equals(url); }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri uri = req.getUrl();
                if ("GET".equals(req.getMethod()) && "https".equals(uri.getScheme()) &&
                    "appassets.androidplatform.net".equals(uri.getHost()) && uri.getPort() == -1 &&
                    uri.getPath() != null && uri.getPath().startsWith("/assets/")) {
                    WebResourceResponse response = loader.shouldInterceptRequest(uri);
                    if (response != null) return response;
                }
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
        });
        if (!legacyBridge) {
            WebViewCompat.addWebMessageListener(web, "ConfigureNative", Collections.singleton(ORIGIN),
                (view, message, sourceOrigin, isMainFrame, reply) -> {
                    if (!isMainFrame || !"https".equals(sourceOrigin.getScheme()) || !"appassets.androidplatform.net".equals(sourceOrigin.getHost()) || (sourceOrigin.getPort()!=-1 && sourceOrigin.getPort()!=443) || !ENTRY.equals(view.getUrl())) return;
                    handle(message.getData(), reply::postMessage);
                });
        }
        setContentView(web);
        if (Build.VERSION.SDK_INT >= 35) {
            web.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
            web.requestApplyInsets();
        }
        web.loadUrl(ENTRY);
    }

    public final class LegacyBridge {
        @JavascriptInterface public void postMessage(String raw) {
            runOnUiThread(()->{
                if(web==null||!legacyBridge||!ENTRY.equals(web.getUrl())||isFinishing()||isDestroyed())return;
                handle(raw,message->{
                    if(web!=null&&ENTRY.equals(web.getUrl()))web.evaluateJavascript("if(window.ConfigureNative&&typeof window.ConfigureNative.onmessage==='function')window.ConfigureNative.onmessage({data:"+JSONObject.quote(message)+"});",null);
                });
            });
        }
    }
    private void handle(String raw, Reply reply) {
        if (raw == null || raw.length() > 4096) return;
        try {
            JSONObject request = new JSONObject(raw);
            String id = request.optString("id");
            String ip = request.optString("ip");
            String type = request.optString("type");
            if (!id.matches("[a-fA-F0-9-]{36}") || !LocalProbe.allowed(ip)) return;
            if ("hello".equals(type)) {
                JSONObject info=LocalProbe.result("hello");info.put("version","0.6.3-lab");info.put("automation",true);info.put("profileSaved",CredentialProfile.exists(this,DeviceProfile.ORIGINAL));org.json.JSONArray profiles=new org.json.JSONArray();for(String model:DeviceProfile.KEYS)if(CredentialProfile.exists(this,model))profiles.put(model);info.put("savedProfiles",profiles);info.put("transport",legacyBridge?"legacy-local":"web-message");send(reply,id,info);
            } else if ("profileClear".equals(type)) {
                try{CredentialProfile.clear(this,request.optString("modelKey"));send(reply,id,LocalProbe.result("profile_cleared"));}
                catch(Exception e){send(reply,id,LocalProbe.result("error"));}
            } else if ("profileImport".equals(type)) {
                if(profileFileReply!=null||automationReply!=null||busy.get()){send(reply,id,LocalProbe.result("error"));return;}
                profileFileReply=reply;profileFileId=id;
                Intent chooser=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                chooser.addCategory(Intent.CATEGORY_OPENABLE);chooser.setType("*/*");
                chooser.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"application/json","text/plain","application/octet-stream"});
                try{startActivityForResult(chooser,432);}catch(Exception e){profileFileReply=null;profileFileId=null;send(reply,id,LocalProbe.result("error"));}
            } else if ("automate".equals(type)) {
                JSONObject params=request.optJSONObject("parameters");
                String expectedIp="";try{if(params!=null)expectedIp=DeviceProfile.startIp(params);}catch(Exception ignored){}
                if (automationReply != null || busy.get() || !expectedIp.equals(ip) || params==null) {
                    send(reply,id,LocalProbe.result("error"));return;
                }
                try{
                    if(params.optBoolean("useSavedProfile",false))CredentialProfile.hydrate(this,params);
                    if(!AutomationJob.valid(params)){send(reply,id,LocalProbe.result("error"));return;}
                    if(params.optBoolean("rememberProfile",false)&&!params.optBoolean("useSavedProfile",false))CredentialProfile.remember(this,params);
                    if(!AutomationJob.put(params)){send(reply,id,LocalProbe.result("error"));return;}
                }catch(Exception ex){send(reply,id,LocalProbe.result("error"));return;}
                automationReply=reply;automationId=id;
                try{startActivityForResult(new Intent(this,AutomationActivity.class),431);}
                catch(Exception e){AutomationJob.take();automationReply=null;automationId=null;send(reply,id,LocalProbe.result("error"));}
            } else if ("openLogin".equals(type) || "openPage".equals(type)) {
                String path = "openLogin".equals(type) ? "/admin/login.asp" : request.optString("path");
                if (!allowedPage(path)) { send(reply, id, LocalProbe.result("error")); return; }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("http://" + ip + path)));
                    send(reply, id, LocalProbe.result("opened"));
                } catch (Exception e) { send(reply, id, LocalProbe.result("error")); }
            } else if ("probe".equals(type)) {
                if (!busy.compareAndSet(false, true)) { send(reply, id, LocalProbe.result("busy")); return; }
                worker.execute(() -> {
                    JSONObject outcome;
                    try { outcome = LocalProbe.run(this, ip); }
                    catch (Exception e) { outcome = LocalProbe.result("error"); }
                    finally { busy.set(false); }
                    JSONObject finalOutcome = outcome;
                    runOnUiThread(() -> { if (!isFinishing() && !isDestroyed()) send(reply, id, finalOutcome); });
                });
            }
        } catch (Exception ignored) { /* Invalid requests never execute. */ }
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data) {
        super.onActivityResult(requestCode,resultCode,data);
        if(requestCode==432){
            Reply fileReply=profileFileReply;String id=profileFileId;profileFileReply=null;profileFileId=null;
            if(fileReply==null)return;
            JSONObject out=LocalProbe.result("profile_file");
            try{
                if(resultCode==RESULT_OK&&data!=null&&data.getData()!=null&&"content".equals(data.getData().getScheme())){
                    try(java.io.InputStream in=getContentResolver().openInputStream(data.getData());java.io.ByteArrayOutputStream bytes=new java.io.ByteArrayOutputStream()){
                        if(in==null)throw new java.io.IOException("file");
                        byte[] buf=new byte[1024];int n;while((n=in.read(buf))!=-1){if(bytes.size()+n>8192)throw new java.io.IOException("size");bytes.write(buf,0,n);}
                        String value=new String(bytes.toByteArray(),java.nio.charset.StandardCharsets.UTF_8);
                        // Only return a JSON object; UI and job validate schema and permitted presets.
                        new JSONObject(value);out.put("profileText",value);
                    }
                }
            }catch(Exception e){out=LocalProbe.result("error");}
            send(fileReply,id,out);return;
        }
        if(requestCode!=431||automationReply==null)return;
        JSONObject out=LocalProbe.result("automation");
        try{if(resultCode==RESULT_OK&&data!=null)out.put("steps",new org.json.JSONArray(data.getStringExtra("steps")));else out.put("steps",new org.json.JSONArray());}catch(Exception ignored){}
        send(automationReply,automationId,out);automationReply=null;automationId=null;
    }
    private static boolean allowedPage(String path) {
        return "/admin/login.asp".equals(path) || "/net_eth_links.asp".equals(path)
            || "/admin/wlbasic.asp".equals(path) || "/wlwpa.asp".equals(path)
            || "/net_dhcpd.asp".equals(path);
    }
    private void send(Reply reply, String id, JSONObject outcome) {
        try { outcome.put("id", id); reply.postMessage(outcome.toString()); }
        catch (Exception ignored) { /* Page may have been destroyed. */ }
    }
    @Override protected void onDestroy() {
        worker.shutdownNow();
        if (web != null) { if(legacyBridge) web.removeJavascriptInterface("ConfigureLegacy");web.stopLoading(); web.destroy(); }
        super.onDestroy();
    }
}
