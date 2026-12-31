package br.com.staelrichard.configure;

import android.app.Activity;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JsResult;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceError;
import android.widget.*;
import android.graphics.Color;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public final class AutomationActivity extends Activity {
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final String[] ids={"login","password","relogin","wan","wifi2","security2","lan","reconnect","wifi5","security5","save"};
    private final String[] labels={"Login de fábrica","Troca de senha administrativa","Login com nova senha","WAN PPPoE / VLAN","Wi-Fi 2.4 GHz","Segurança 2.4 GHz","LAN / DHCP","Reconexão ao novo IP","Wi-Fi 5 GHz","Segurança 5 GHz","Salvar padrão / reiniciar"};
    private final String[] states=new String[ids.length], messages=new String[ids.length];
    private JSONObject job;
    private String script,ip="192.168.1.1",phase="",operation="";
    private int current=0, generation=0, activeNavigation=0, submittedFromNav=-1;
    private boolean processing=false, finished=false, changed=false, bound=false, waitingCaptcha=false, waitingReconnect=false;
    private WebView web;
    private TextView title,log;
    private Button action,exit;
    private ConnectivityManager cm;
    private Network previousNetwork;
    private final Runnable timeout=()->{
        if(finished)return;
        if(current==6 && (phase.equals("response")||phase.equals("verify")))pauseReconnect(true);
        else stop("timeout","Tempo esgotado. A gravação pode ter ocorrido; não será repetida.");
    };
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        for(int i=0;i<ids.length;i++){states[i]="pending";messages[i]="Não executada.";}
        job=AutomationJob.take();
        if(!AutomationJob.valid(job)){finish();return;}
        try(InputStream input=getAssets().open("vsol.js");ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[4096];int n;while((n=input.read(buf))!=-1)out.write(buf,0,n);
            script=new String(out.toByteArray(),StandardCharsets.UTF_8);
        }catch(Exception e){finish();return;}
        cm=getSystemService(ConnectivityManager.class);
        previousNetwork=cm.getBoundNetworkForProcess();
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(12,12,12,12);
        root.setBackgroundColor(Color.rgb(16,27,44));
        title=new TextView(this);title.setTextColor(Color.WHITE);title.setTextSize(19);root.addView(title);
        log=new TextView(this);log.setTextColor(Color.LTGRAY);log.setTextSize(13);log.setTextIsSelectable(true);root.addView(log);
        action=new Button(this);action.setVisibility(android.view.View.GONE);root.addView(action);
        exit=new Button(this);exit.setText("Interromper e registrar");exit.setOnClickListener(v->{if(!finished)stop("cancelled","Execução interrompida pelo técnico; gravações anteriores não são desfeitas.");else returnResult();});root.addView(exit);
        web=new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        if(android.os.Build.VERSION.SDK_INT>=35){
            root.setOnApplyWindowInsetsListener((v,insets)->{android.graphics.Insets b=insets.getInsets(android.view.WindowInsets.Type.systemBars()|android.view.WindowInsets.Type.displayCutout()|android.view.WindowInsets.Type.ime());v.setPadding(12+b.left,12+b.top,12+b.right,12+b.bottom);return insets;});root.requestApplyInsets();
        }
        setContentView(root);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(false);
        web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);
        web.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);web.getSettings().setSupportMultipleWindows(false);
        web.getSettings().setSaveFormData(false);web.getSettings().setCacheMode(android.webkit.WebSettings.LOAD_NO_CACHE);
        web.setOnTouchListener((v,event)->!waitingCaptcha);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onJsAlert(WebView v,String url,String message,JsResult result){result.confirm();return true;}
            @Override public boolean onJsConfirm(WebView v,String url,String message,JsResult result){result.cancel();stop("confirmation","Firmware solicitou confirmação adicional. Nenhuma confirmação automática foi dada.");return true;}
        });
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !allowed(r.getUrl());}
            @Override public boolean shouldOverrideUrlLoading(WebView v,String url){return !allowed(Uri.parse(url));}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                if(allowed(r.getUrl()))return null;
                return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){activeNavigation++;if(!allowed(Uri.parse(url)))stop("origin","Navegação fora do endereço permitido.");}
            @Override public void onPageFinished(WebView v,String url){
                if(finished||waitingReconnect||processing||waitingCaptcha||!url.equals(v.getUrl())||!allowed(Uri.parse(url)))return;
                handler.removeCallbacks(timeout);final int nav=activeNavigation;handler.postDelayed(()->{if(!finished&&!waitingCaptcha&&!waitingReconnect&&!processing&&nav==activeNavigation&&url.equals(web.getUrl()))loaded(url);},350);
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError error){
                if(!r.isForMainFrame()||finished||waitingReconnect)return;
                if(current==6&&phase.equals("response"))pauseReconnect(true);else stop("network","A página não respondeu. A operação não será repetida automaticamente.");
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse response){
                if(r.isForMainFrame()&&!finished&&!waitingReconnect)stop("http_"+response.getStatusCode(),"Resposta HTTP de erro; etapa interrompida.");
            }
        });
        if(!bindWifi()){stop("wifi","Conecte-se exclusivamente ao Wi-Fi da ONT de bancada.");return;}
        // Clear old ONT session, never persist credentials; the local app has no cookies.
        CookieManager.getInstance().removeAllCookies(ok->{if(!finished)load("loginPrepare","/admin/login.asp","prepare");});
    }
    private boolean allowed(Uri u){return "http".equals(u.getScheme())&&ip.equals(u.getHost())&&(u.getPort()==-1||u.getPort()==80)&&u.getUserInfo()==null;}
    private boolean bindWifi(){
        try{
            Network wifi=null;
            for(Network n:cm.getAllNetworks()){
                NetworkCapabilities cap=cm.getNetworkCapabilities(n);
                if(cap!=null&&cap.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)&&cap.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)){
                    if(wifi!=null&&!wifi.equals(n))return false;wifi=n;
                }
            }
            bound=wifi!=null&&cm.bindProcessToNetwork(wifi);return bound;
        }catch(Exception e){return false;}
    }
    private void show(){
        title.setText("CONFIGURE 0.3.0 · "+(finished?"Execução encerrada":labels[current]));
        StringBuilder s=new StringBuilder();for(int i=0;i<ids.length;i++){if(!"pending".equals(states[i])||i==current)s.append(labels[i]).append(": ").append(messages[i]).append("\n");}
        log.setText(s.toString());
    }
    private void mark(String state,String msg){states[current]=state;messages[current]=msg;show();}
    private void load(String op,String path,String nextPhase){
        if(finished)return;generation++;processing=false;waitingCaptcha=false;waitingReconnect=false;action.setVisibility(android.view.View.GONE);
        operation=op;phase=nextPhase;mark("running","Carregando formulário da ONT…");handler.removeCallbacks(timeout);handler.postDelayed(timeout,25000);
        web.loadUrl("http://"+ip+path);
    }
    private String path(String op){
        if(op.startsWith("wan"))return "/net_eth_links.asp";
        if(op.startsWith("wifi"))return "/admin/wlbasic.asp";
        if(op.startsWith("security"))return "/wlwpa.asp";
        if(op.startsWith("lan"))return "/net_dhcpd.asp";
        if(op.equals("password"))return "/formAdminPSK.asp";
        return "/admin/login.asp";
    }
    private void loaded(String url){
        if(finished||waitingCaptcha||waitingReconnect||processing)return;
        String p=Uri.parse(url).getPath();
        if(phase.equals("response")){
            if(activeNavigation<=submittedFromNav){handler.postDelayed(timeout,25000);return;}
            if(operation.equals("loginSend")){
                if(current==0&&"/formAdminPSK.asp".equals(p)){mark("done","Redirecionamento de troca obrigatória confirmado.");current=1;operation="password";phase="prepare";evaluate("password");return;}
                if((current==2||current==7)&&"/mobile/index_mobile.asp".equals(p)){
                    if(current==7){operation="lanVerify";load(operation,path(operation),"verify");return;}
                    states[1]="done";messages[1]="Nova senha autenticada.";mark("done","Sessão autenticada após a troca.");current=3;load("wan",path("wan"),"prepare");return;
                }
                stop("login_response","Resposta de login não reconhecida. Verifique o código/credencial e o estado da ONT.");return;
            }
            if(operation.equals("password")){
                if("/admin/login.asp".equals(p)||"/mobile/login_mobile.asp".equals(p)){
                    mark("running","Troca enviada; aguardando confirmação por nova autenticação.");current=2;load("loginPrepare","/admin/login.asp","prepare");return;
                }
                stop("password_response","Retorno da alteração de senha não reconhecido.");return;
            }
            if(operation.equals("lan")){pauseReconnect(true);return;}
            if("/admin/login.asp".equals(p)||"/mobile/login_mobile.asp".equals(p)){stop("session","Sessão perdida após envio; resultado desconhecido.");return;}
            // Independent GET for readback, not a repeated POST.
            String verify=operation+"Verify";load(verify,path(verify),"verify");return;
        }
        if(operation.startsWith("login")){
            if(!"/admin/login.asp".equals(p)&&!"/mobile/login_mobile.asp".equals(p)){stop("login_page","Página de login inesperada.");return;}
        }else if(!path(operation).equals(p)){stop("page","O endereço do formulário não corresponde ao mapeamento.");return;}
        evaluate(operation);
    }
    private JSONObject data(String op)throws Exception{
        JSONObject d=new JSONObject();
        if(op.startsWith("login")){d.put("admin",job.getString("admin"));d.put("adminPassword",job.getString(current==0?"adminPassword":"newPassword"));}
        if(op.equals("password")){d.put("adminPassword",job.getString("adminPassword"));d.put("newPassword",job.getString("newPassword"));}
        if(op.startsWith("wan")){d.put("vlan",job.getString("vlan"));d.put("pppoeUser",job.getString("pppoeUser"));if(op.equals("wan"))d.put("pppoePassword",job.getString("pppoePassword"));}
        if(op.startsWith("wifi")){d.put("band",current==4?"1":"0");d.put("ssid",job.getString("ssid"));}
        if(op.startsWith("security")){d.put("band",current==5?"1":"0");d.put("wifiPassword",job.getString("wifiPassword"));}
        return d;
    }
    private void evaluate(String op){
        if(finished||processing||web.getUrl()==null||!allowed(Uri.parse(web.getUrl())))return;
        processing=true;final int seq=++generation;final int navAtEval=activeNavigation;
        handler.removeCallbacks(timeout);handler.postDelayed(timeout,25000);
        try{
            String js="(()=>{const STEP_ARG="+JSONObject.quote(op)+";const DATA_ARG="+data(op).toString()+";return ("+script+");})()";
            web.evaluateJavascript(js,raw->{
                if(finished||seq!=generation)return;processing=false;
                try{
                    String code=new JSONObject(raw).optString("code");
                    if("captcha".equals(code)||"captcha_empty".equals(code)){
                        handler.removeCallbacks(timeout);waitingCaptcha=true;
                        mark("running","Digite somente o código de verificação exibido abaixo.");
                        action.setText("Enviar código e continuar");action.setVisibility(android.view.View.VISIBLE);
                        action.setOnClickListener(v->{if(!waitingCaptcha)return;waitingCaptcha=false;action.setVisibility(android.view.View.GONE);operation="loginSend";evaluate("loginSend");});
                        return;
                    }
                    if("submitted".equals(code)){
                        phase="response";operation=op;submittedFromNav=navAtEval;
                        if(!op.equals("loginSend"))changed=true;
                        mark("running","Envio solicitado. Aguardando resposta da ONT…");return;
                    }
                    if("verified".equals(code)){handler.removeCallbacks(timeout);verified();return;}
                    if(!code.matches("[a-zA-Z0-9_]{1,64}"))code="invalid_response";
                    stop(code,"Formulário ou leitura não confirmado. Nenhum novo envio automático.");
                }catch(Exception e){stop("invalid_response","Resposta do formulário inválida.");}
            });
        }catch(Exception e){processing=false;stop("script","Falha interna na preparação.");}
    }
    private void verified(){
        mark("done","Parâmetros conferidos na leitura posterior.");
        switch(current){
            case 3: current=4;load("wifi",path("wifi"),"prepare");break;
            case 4: current=5;load("security",path("security"),"prepare");break;
            case 5: current=6;load("lan",path("lan"),"prepare");break;
            case 7: states[6]="done";messages[6]="LAN confirmada no novo endereço.";current=8;load("wifi",path("wifi"),"prepare");break;
            case 8: current=9;load("security",path("security"),"prepare");break;
            case 9: current=10;stop("save_not_mapped","Salvar como padrão e reiniciar ainda não possuem URL completa validada; não executados.");break;
            default: stop("sequence","Etapa inesperada.");
        }
    }
    private void pauseReconnect(boolean lan){
        if(finished)return;generation++;processing=false;handler.removeCallbacks(timeout);web.stopLoading();
        mark("running","A alteração de LAN pode ter ocorrido; resultado ainda desconhecido.");
        current=7;ip="192.168.200.254";waitingReconnect=true;
        mark("running","Reconecte o Android ao Wi-Fi da ONT e volte. Não altere parâmetros manualmente.");
        action.setText("Já reconectei — testar novo IP");action.setVisibility(android.view.View.VISIBLE);
        action.setOnClickListener(v->{if(!waitingReconnect)return;if(!bindWifi()){mark("running","Wi-Fi não identificado. Reconecte e tente novamente.");return;}load("loginPrepare","/admin/login.asp","prepare");});
    }
    private void stop(String code,String message){
        if(finished)return;finished=true;generation++;processing=false;waitingCaptcha=false;waitingReconnect=false;
        handler.removeCallbacks(timeout);action.setVisibility(android.view.View.GONE);if(web!=null)web.stopLoading();
        mark("failed",message+" ["+code+"]");exit.setText("Encerrar e salvar relatório");
        job=null;
    }
    private void returnResult(){
        try{
            JSONArray arr=new JSONArray();for(int i=0;i<ids.length;i++){JSONObject s=new JSONObject();s.put("id",ids[i]);s.put("label",labels[i]);s.put("state",states[i]);s.put("message",messages[i]);arr.put(s);}
            Intent out=new Intent();out.putExtra("steps",arr.toString());setResult(RESULT_OK,out);
        }catch(Exception e){setResult(RESULT_CANCELED);}
        finish();
    }
    @Override public void onBackPressed(){if(!finished)stop("cancelled","Execução interrompida; não repita a configuração sem conferir o estado.");else returnResult();}
    @Override protected void onDestroy(){
        handler.removeCallbacksAndMessages(null);job=null;if(web!=null){web.stopLoading();web.destroy();}
        CookieManager.getInstance().removeAllCookies(null);
        if(bound&&cm!=null)try{cm.bindProcessToNetwork(previousNetwork);}catch(Exception ignored){}
        super.onDestroy();
    }
}
