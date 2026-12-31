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
import androidx.webkit.JavaScriptReplyProxy;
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
    private JavaScriptReplyProxy automationReply;
    private String automationId;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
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
        web.setWebViewClient(new WebViewClient() {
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
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "ConfigureNative", Collections.singleton(ORIGIN),
                (view, message, sourceOrigin, isMainFrame, reply) -> {
                    if (!isMainFrame || !ORIGIN.equals(sourceOrigin.toString()) || !ENTRY.equals(view.getUrl())) return;
                    handle(message.getData(), reply);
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

    private void handle(String raw, JavaScriptReplyProxy reply) {
        if (raw == null || raw.length() > 4096) return;
        try {
            JSONObject request = new JSONObject(raw);
            String id = request.optString("id");
            String ip = request.optString("ip");
            String type = request.optString("type");
            if (!id.matches("[a-fA-F0-9-]{36}") || !LocalProbe.allowed(ip)) return;
            if ("automate".equals(type)) {
                if (automationReply != null || busy.get() || !"192.168.1.1".equals(ip) || !AutomationJob.put(request.optJSONObject("parameters"))) {
                    send(reply,id,LocalProbe.result("error"));return;
                }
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
    private void send(JavaScriptReplyProxy reply, String id, JSONObject outcome) {
        try { outcome.put("id", id); reply.postMessage(outcome.toString()); }
        catch (Exception ignored) { /* Page may have been destroyed. */ }
    }
    @Override protected void onDestroy() {
        worker.shutdownNow();
        if (web != null) { web.stopLoading(); web.destroy(); }
        super.onDestroy();
    }
}
