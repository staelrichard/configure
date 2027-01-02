package br.com.staelrichard.configure;

import android.app.Activity;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.net.LinkProperties;
import android.net.LinkAddress;
import android.net.wifi.WifiManager;
import android.net.wifi.WifiInfo;
import android.content.pm.PackageManager;
import android.Manifest;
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
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public final class AutomationActivity extends Activity {
    private final Handler handler=new Handler(Looper.getMainLooper());
    private final String[] ids={"login","password","relogin","wan","wifi2","security2","lan","reconnect","wifi5","security5","save","wanDelete","diagnostics","final","remote","firewall"};
    private final String[] labels={"Login de fábrica","Troca de senha administrativa","Login com nova senha","WAN PPPoE / VLAN","Wi-Fi 2.4 GHz","Segurança 2.4 GHz","LAN / DHCP","Reconexão ao novo IP","Wi-Fi 5 GHz","Segurança 5 GHz","Salvar padrão / reiniciar","Remoção da WAN original","Mapeamento estrutural","Validação após reconexão","HTTP remoto de gestão","Firewall de gestão"};
    private final String[] states=new String[ids.length], messages=new String[ids.length];
    private JSONObject job;
    private final String[] scanPaths={"/net_eth_links.asp","/admin/wlbasic.asp","/wlwpa.asp","/net_dhcpd.asp","/secu_firewall_level.asp","/rmtacc.asp"};
    private final String[] finalOps={"wanVerify","lanVerify","wifiVerify","securityVerify","wifiVerify","securityVerify"};
    private final StringBuilder diagnostics=new StringBuilder();
    private int scanIndex=0,finalIndex=0,wanSelection=0;
    private JSONArray wanBefore=new JSONArray(),wanTried=new JSONArray();
    private boolean radioSelecting=false,wanSnapshotKnown=false,resumeAfterLogin=false,resumeAfterWan=false,resumeAfterCore=false,preSaveReadback=false;
    private String originalWan="",newWan="",reconnectOp="";
    private boolean deleteRequested=false,saveRequested=false,remoteRequested=false,firewallConfirmed=false,remoteWriteAttempted=false,remoteConfirmed=false;
    private boolean scanActive=false;
    private boolean wanOnly=false, deferredPassword=false,latePasswordAttempted=false,latePasswordConfirmed=false;
    private String script,ip="192.168.1.1",phase="",operation="";
    private int current=0, generation=0, activeNavigation=0, submittedFromNav=-1;
    private boolean processing=false, finished=false, changed=false, bound=false, waitingCaptcha=false, waitingReconnect=false;
    private WebView web;
    private TextView title,log,reconnectInfo;
    private ScrollView logScroll;
    private Button wifiSettings;
    private final StringBuilder liveLog=new StringBuilder();
    private boolean foreground=false,reconnectExpected5=false,manualCaptchaOnly=false,autoLoginInFlight=false;
    private String captchaCode="";
    private long reconnectAutoNotBefore=0;
    private TextRecognizer recognizer;
    private final Runnable reconnectPoll=new Runnable(){
        @Override public void run(){
            if(finished||!waitingReconnect)return;
            if(foreground&&reconnectExpected5&&android.os.SystemClock.elapsedRealtime()>=reconnectAutoNotBefore&&onExpectedWifi()&&bindWifi()){
                continueReconnect();return;
            }
            handler.postDelayed(this,1800);
        }
    };
    private Button action,exit;
    private ConnectivityManager cm;
    private Network previousNetwork;
    private final Runnable timeout=()->{
        if(finished)return;
        if(scanActive){scanNext("Sem resposta");return;}
        if(operation.equals("loginSend")&&autoLoginInFlight){fallbackLogin();return;}
        if(operation.equals("latePassword")&&phase.equals("response")){
            web.evaluateJavascript("window.__configurePasswordCommit || 'unknown'",raw->{
                if(finished)return;
                if("\"authorized\"".equals(raw))verifyLatePassword();
                else stop("late_password_commit","Não foi possível confirmar o envio da troca de senha. Não será repetido nem salvo.");
            });return;
        }
        if((operation.equals("wan")||operation.equals("wanUpdate"))&&phase.equals("response")){
            web.evaluateJavascript("window.__configureWanCommit || 'unknown'",raw->{
                if(finished)return;
                String status=raw==null?"unknown":raw.replace("\"","");
                if(status.matches("blocked_(action|target|values|encoding|form)|click_error|pending"))
                    stop("wan_"+status,"Envio WAN não autorizado ou não confirmado pelo botão. Nenhuma repetição automática.");
                else stop("timeout","Tempo esgotado. A gravação pode ter ocorrido; não será repetida.");
            });return;
        }
        if(current==10&&phase.equals("response")){
            web.evaluateJavascript("window.__configureSaveCommit || 'unknown'",raw->{
                if(finished)return;
                String status=raw==null?"unknown":raw.replace("\"","");
                if(status.matches("blocked_form|click_error|pending"))stop("save_"+status,"Salvamento não confirmado pelo botão original. Nenhum novo envio automático.");
                else if(deferredPassword)stop("save_unconfirmed","Salvamento solicitado, mas não houve resposta da ONT. Sem nova tentativa automática.");
                else pauseReboot();
            });return;
        }
        if(current==6 && phase.equals("response"))pauseReconnect(true);
        else if(isWifiWrite())pauseWifi();
        else stop("timeout","Tempo esgotado. A gravação pode ter ocorrido; não será repetida.");
    };
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        for(int i=0;i<ids.length;i++){states[i]="pending";messages[i]="Não executada.";}
        job=AutomationJob.take();
        if(!AutomationJob.valid(job)){finish();return;}
        ip=DeviceProfile.startIp(job);
        deferredPassword=DeviceProfile.passwordAtEnd(job.optString("modelKey"));
        wanOnly=job.optBoolean("wanOnly",false);
        if(wanOnly){for(int i:new int[]{4,5,6,7,8,9,11,14,15}){states[i]="cancelled";messages[i]="Fora do escopo: configuração preservada.";}}
        resumeAfterLogin=job.optBoolean("resumeAfterLogin",false);
        resumeAfterWan=(resumeAfterLogin||(deferredPassword&&job.optBoolean("maxprintResumeWan",false)))&&job.optBoolean("resumeAfterWan",false);
        resumeAfterCore=resumeAfterWan&&job.optBoolean("resumeAfterCore",false);
        if(resumeAfterCore){ip="192.168.200.254";preSaveReadback=true;}
        if(resumeAfterLogin){current=2;states[0]="cancelled";messages[0]="Retomada: login de fábrica não repetido.";states[1]="cancelled";messages[1]="Retomada: senha administrativa não será alterada.";}
        deleteRequested=!resumeAfterWan&&job.optBoolean("deleteOriginal",false);saveRequested=job.optBoolean("saveDefault",false);remoteRequested=job.optBoolean("remoteLab",false);
        try(InputStream input=getAssets().open("vsol.js");ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[4096];int n;while((n=input.read(buf))!=-1)out.write(buf,0,n);
            script=new String(out.toByteArray(),StandardCharsets.UTF_8);
        }catch(Exception e){finish();return;}
        cm=getSystemService(ConnectivityManager.class);
        previousNetwork=cm.getBoundNetworkForProcess();
        LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(12,12,12,12);
        root.setBackgroundColor(Color.rgb(38,6,50));
        title=new TextView(this);title.setTextColor(Color.WHITE);title.setTextSize(19);root.addView(title);
        logScroll=new ScrollView(this);logScroll.setFillViewport(false);
        log=new TextView(this);log.setTextColor(Color.LTGRAY);log.setTextSize(13);
        logScroll.addView(log,new ScrollView.LayoutParams(-1,-2));
        root.addView(logScroll,new LinearLayout.LayoutParams(-1,(int)(150*getResources().getDisplayMetrics().density)));
        reconnectInfo=new TextView(this);reconnectInfo.setTextColor(Color.WHITE);reconnectInfo.setTextSize(15);reconnectInfo.setVisibility(android.view.View.GONE);root.addView(reconnectInfo);
        wifiSettings=new Button(this);wifiSettings.setText("Abrir configurações Wi-Fi");wifiSettings.setVisibility(android.view.View.GONE);
        wifiSettings.setOnClickListener(v->{try{startActivity(new Intent(Settings.ACTION_WIFI_SETTINGS));}catch(Exception ignored){}});root.addView(wifiSettings);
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
            @Override public boolean onJsAlert(WebView v,String url,String message,JsResult result){
                result.confirm();
                if(deferredPassword&&current==10&&operation.equals("save")&&phase.equals("response")&&message!=null&&message.toLowerCase(java.util.Locale.ROOT).matches("(?s).*(erro|falhou|falha|error|failed|failure|não foi possível|nao foi possivel).*")){
                    handler.post(()->{if(!finished)stop("save_rejected","A ONT informou erro no salvamento. Não será repetido.");});return true;
                }
                if(autoLoginInFlight&&operation.equals("loginSend")&&message!=null&&message.toLowerCase(java.util.Locale.ROOT).matches("(?s).*(código|codigo|captcha|verification code|check code).*"))handler.post(()->{if(!finished&&autoLoginInFlight)fallbackLogin();});
                return true;
            }
            @Override public boolean onJsConfirm(WebView v,String url,String message,JsResult result){String m=message==null?"":message.toLowerCase(java.util.Locale.ROOT);
                if(!finished&&allowed(Uri.parse(url))&&phase.equals("response")&&((current==11&&deleteRequested&&operation.equals("wanDelete")&&m.matches("(?s).*(excluir|delete|remover).*"))||(current==10&&saveRequested&&operation.equals("save")&&m.matches("(?s).*(padrão|default).*")))){result.confirm();return true;}
                result.cancel();stop("confirmation","Firmware solicitou confirmação adicional. Nenhuma confirmação automática foi dada.");return true;}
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
                if(scanActive&&!scanPaths[scanIndex].equals(Uri.parse(url).getPath())&&!"/admin/login.asp".equals(Uri.parse(url).getPath())&&!"/mobile/login_mobile.asp".equals(Uri.parse(url).getPath()))return;
                handler.removeCallbacks(timeout);final int nav=activeNavigation;handler.postDelayed(()->{if(!finished&&!waitingCaptcha&&!waitingReconnect&&!processing&&nav==activeNavigation&&url.equals(web.getUrl()))loaded(url);},350);
            }
            @Override public void onReceivedError(WebView v,WebResourceRequest r,WebResourceError error){
                if(!r.isForMainFrame()||finished||waitingReconnect)return;
                if(scanActive){if(scanPaths[scanIndex].equals(r.getUrl().getPath()))scanNext("Falha de acesso");return;}if(current==10&&phase.equals("response")){if(deferredPassword)stop("save_unconfirmed","Conexão interrompida antes da resposta de salvamento. Estado não confirmado; não repetir automaticamente.");else pauseReboot();}else if(current==6&&phase.equals("response"))pauseReconnect(true);else if(isWifiWrite())pauseWifi();else stop("network","A página não respondeu. A operação não será repetida automaticamente.");
            }
            @Override public void onReceivedHttpError(WebView v,WebResourceRequest r,WebResourceResponse response){
                if(r.isForMainFrame()&&!finished&&!waitingReconnect){if(scanActive){if(scanPaths[scanIndex].equals(r.getUrl().getPath()))scanNext("HTTP "+response.getStatusCode());}else stop("http_"+response.getStatusCode(),"Resposta HTTP de erro; etapa interrompida.");}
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
        title.setText("CONFIGURE 0.6.3 · "+(finished?"Execução encerrada":labels[current]));
        log.setText(liveLog.toString());logScroll.post(()->logScroll.fullScroll(android.view.View.FOCUS_DOWN));
    }
    private void mark(String state,String msg){
        if(!state.equals(states[current])||!msg.equals(messages[current])){
            liveLog.append(labels[current]).append(": ").append(current==12&&msg.length()>110?"Estrutura registrada no relatório.":msg).append("\n");
        }
        states[current]=state;messages[current]=msg;show();
    }
    private boolean isWifiWrite(){return (current==4||current==5||current==8||current==9)&&(phase.equals("response")||operation.equals("wifiVerify")||operation.equals("securityVerify"));}
    private void scanNext(String outcome){
        if(!scanActive||finished)return;
        if(outcome!=null){diagnostics.append(scanPaths[scanIndex]).append(": ").append(outcome).append(" | ");scanIndex++;}
        if(scanIndex<scanPaths.length){load("inspect",scanPaths[scanIndex],"scan");return;}
        scanActive=false;states[12]="done";messages[12]=diagnostics.length()>0?diagnostics.substring(0,Math.min(2500,diagnostics.length())):"Sem formulários encontrados.";
        if(wanOnly){current=3;load("wanUpdate",path("wanUpdate"),"prepare");return;}
        if(resumeAfterCore){states[11]="cancelled";messages[11]="Retomada: nenhuma WAN será removida.";current=13;finalIndex=0;load(finalOps[0],path(finalOps[0]),"verify");return;}
        current=3;if(resumeAfterWan){states[11]="cancelled";messages[11]="Retomada: nenhuma WAN será removida.";load("wanVerify",path("wanVerify"),"verify");}else load("wanSnapshot",path("wan"),"prepare");
    }
    private void load(String op,String path,String nextPhase){
        if(finished)return;
        if(op.equals("remote")){
            if(!remoteRequested||!firewallConfirmed||remoteWriteAttempted){stop("remote_prerequisite","Gravação HTTP bloqueada: firewall não confirmado, autorização ausente ou nova tentativa não permitida.");return;}
            remoteWriteAttempted=true;
        }
        if(op.equals("firewall")&&!remoteRequested){stop("firewall_not_authorized","Firewall de gestão não autorizado.");return;}
        generation++;processing=false;waitingCaptcha=false;waitingReconnect=false;hideReconnect();action.setVisibility(android.view.View.GONE);
        operation=op;phase=nextPhase;radioSelecting=false;
        if(op.equals("loginPrepare")){manualCaptchaOnly=false;autoLoginInFlight=false;captchaCode="";}wanSelection=0;wanTried=new JSONArray();mark("running","Carregando formulário da ONT…");handler.removeCallbacks(timeout);handler.postDelayed(timeout,25000);
        if(op.startsWith("wifi")||op.startsWith("security")){
            // Exact 302 navigation captured by the technician in the 2.4 GHz menu.
            // Select the radio even before readback/reconnect; then confirm its form.
            radioSelecting=true;
            mark("running","Selecionando o rádio pelo menu original da ONT…");
            web.loadUrl("http://"+ip+"/boaform/formWlanRedirect?redirect-url=/wlbasic.asp&wlan_idx="+radioIndex());
        }else web.loadUrl("http://"+ip+path);
    }
    private String radioIndex(){return (current==4||current==5||(current==13&&(finalIndex==2||finalIndex==3)))?"1":"0";}
    private boolean basicPath(String p){return "/wlbasic.asp".equals(p)||"/admin/wlbasic.asp".equals(p);}
    private String path(String op){
        if(op.startsWith("wan"))return "/net_eth_links.asp";
        if(op.startsWith("wifi"))return "/wlbasic.asp";
        if(op.startsWith("security"))return "/wlwpa.asp";
        if(op.startsWith("lan"))return "/net_dhcpd.asp";
        if(op.equals("password"))return "/formAdminPSK.asp";
        if(op.equals("latePassword"))return "/mgm_usr_user.asp";
        if(op.equals("loginProof"))return "/net_eth_links.asp";
        if(op.startsWith("remote"))return "/rmtacc.asp";
        if(op.startsWith("firewall"))return "/secu_firewall_level.asp";
        if(op.equals("save"))return "/mgm_config_file.asp";
        return "/admin/login.asp";
    }
    private void loaded(String url){
        if(finished||waitingCaptcha||waitingReconnect||processing)return;
        String p=Uri.parse(url).getPath();
        if(scanActive){
            if("/admin/login.asp".equals(p)||"/mobile/login_mobile.asp".equals(p)){scanActive=false;stop("session","Sessão perdida durante o mapeamento.");return;}
            if(!scanPaths[scanIndex].equals(p))return;
            evaluate("inspect");return;
        }
        if(radioSelecting){
            if("/boaform/formWlanRedirect".equals(p)){handler.postDelayed(timeout,25000);return;}
            if(!basicPath(p)){stop("band_redirect","Redirecionamento do menu WLAN não reconhecido. Nenhuma configuração Wi-Fi enviada.");return;}
            evaluate("radioCheck");return;
        }
        if(phase.equals("response")){
            if(activeNavigation<=submittedFromNav){handler.postDelayed(timeout,25000);return;}
            if(operation.equals("loginSend")){
                if(current==0&&!deferredPassword&&"/formAdminPSK.asp".equals(p)){autoLoginInFlight=false;mark("done","Redirecionamento de troca obrigatória confirmado.");current=1;operation="password";phase="prepare";evaluate("password");return;}
                if(deferredPassword&&(current==0||current==2||current==7||current==13||!reconnectOp.isEmpty())&&maxDashboard(p)){
                    autoLoginInFlight=false;load("loginProof",path("loginProof"),"verify");return;
                }
                if(!deferredPassword&&(current==2||current==7||current==13||!reconnectOp.isEmpty())&&"/mobile/index_mobile.asp".equals(p)){
                    autoLoginInFlight=false;
                    if(!reconnectOp.isEmpty()){String next=reconnectOp;reconnectOp="";load(next,path(next),"verify");return;}
                    if(current==13){finalIndex=0;String check=wanOnly?"wanUpdateVerify":finalOps[0];load(check,path(check),"verify");return;}
                    if(current==7){operation="lanVerify";load(operation,path(operation),"verify");return;}
                    if(!resumeAfterLogin){states[1]="done";messages[1]="Nova senha autenticada.";}mark("done",resumeAfterLogin?"Sessão autenticada com senha atual, sem nova troca.":"Sessão autenticada após a troca.");current=12;scanActive=true;scanIndex=0;scanNext(null);return;
                }
                if(autoLoginInFlight&&("/admin/login.asp".equals(p)||"/mobile/login_mobile.asp".equals(p))){fallbackLogin();return;}
                stop("login_response","Resposta de login não reconhecida. Verifique o código/credencial e o estado da ONT.");return;
            }
            if(operation.equals("latePassword")){
                // The exact response of this firmware is not yet captured; verify by fresh login, not a second POST.
                if("/mgm_usr_user.asp".equals(p)||"/admin/login.asp".equals(p)||"/mobile/login_mobile.asp".equals(p)||maxDashboard(p)||p.startsWith("/boaform/")){
                    verifyLatePassword();return;
                }
                stop("late_password_response","Retorno da troca de senha não reconhecido. Confira a senha atual antes de retomar.");return;
            }
            if(operation.equals("password")){
                if("/admin/login.asp".equals(p)||"/mobile/login_mobile.asp".equals(p)){
                    mark("running","Troca enviada; aguardando confirmação por nova autenticação.");current=2;load("loginPrepare","/admin/login.asp","prepare");return;
                }
                stop("password_response","Retorno da alteração de senha não reconhecido.");return;
            }
            if(operation.equals("lan")){pauseReconnect(true);return;}
            if(operation.equals("save")){
                if(deferredPassword){
                    if("/admin/login.asp".equals(p)||"/mobile/login_mobile.asp".equals(p)){stop("save_session","O salvamento redirecionou para login sem confirmação; não será repetido.");return;}
                    finishMaxprintSave();return;
                }
                pauseReboot();return;
            }
            if("/admin/login.asp".equals(p)||"/mobile/login_mobile.asp".equals(p)){stop("session","Sessão perdida após envio; resultado desconhecido.");return;}
            // Independent GET for readback, not a repeated POST.
            String verify=operation+"Verify";load(verify,path(verify),"verify");return;
        }
        if(operation.equals("loginProof")){
            if(!path("loginProof").equals(p)){stop("login_proof","Sessão MAXPRINT não confirmada pela página WAN.");return;}
        }else if(operation.startsWith("login")){
            if(!"/admin/login.asp".equals(p)&&!"/mobile/login_mobile.asp".equals(p)){stop("login_page","Página de login inesperada.");return;}
        }else if(!path(operation).equals(p)&&!(operation.startsWith("wifi")&&basicPath(p))){stop("page","O endereço do formulário não corresponde ao mapeamento.");return;}
        evaluate(operation);
    }
    private String loginCredentialKey(){
        if(deferredPassword)return (resumeAfterLogin||latePasswordAttempted||latePasswordConfirmed)?"newPassword":"adminPassword";
        return current==0?"adminPassword":"newPassword";
    }
    private boolean maxDashboard(String path){
        return "/mobile/index_mobile.asp".equals(path)||"/index.asp".equals(path)||"/admin/index.asp".equals(path)||"/index.html".equals(path)||"/admin/index.html".equals(path)||"/top.asp".equals(path)||"/mgm_usr_user.asp".equals(path)||"/".equals(path);
    }
    private void maxLoginAuthenticated(){
        if(!reconnectOp.isEmpty()){String next=reconnectOp;reconnectOp="";load(next,path(next),"verify");return;}
        if(current==13){finalIndex=0;String check=wanOnly?"wanUpdateVerify":finalOps[0];load(check,path(check),"verify");return;}
        if(current==7){load("lanVerify",path("lanVerify"),"verify");return;}
        if(current==2&&latePasswordAttempted&&!resumeAfterLogin){
            latePasswordConfirmed=true;states[1]="done";messages[1]="Troca administrativa confirmada pela nova autenticação.";
            mark("done","Novo login MAXPRINT com a nova senha confirmado; sessão autenticada para salvar.");startSave();return;
        }
        if(current==0||current==2){
            mark("done",resumeAfterLogin?"Sessão autenticada com senha atual.":"Sessão MAXPRINT autenticada com senha de fábrica; troca programada para o final.");
            current=12;scanActive=true;scanIndex=0;scanNext(null);return;
        }
        stop("login_sequence","Autenticação fora da sequência esperada.");
    }
    private void verifyLatePassword(){
        if(!deferredPassword||!latePasswordAttempted){stop("late_password_unconfirmed","Não há envio confirmado para validar.");return;}
        mark("running","Troca solicitada. Novo login obrigatório com a nova senha antes do salvamento.");
        current=2;generation++;processing=false;handler.removeCallbacks(timeout);web.stopLoading();
        CookieManager.getInstance().removeAllCookies(ok->{if(!finished)load("loginPrepare","/admin/login.asp","prepare");});
    }
    private JSONObject data(String op)throws Exception{
        JSONObject d=new JSONObject();
        if(op.equals("loginPrepare")||op.equals("loginSend")||op.equals("loginFill")){d.put("admin",job.getString("admin"));d.put("adminPassword",job.getString(loginCredentialKey()));}
        if(op.equals("loginPrepare"))d.put("autoCaptcha",!manualCaptchaOnly);
        if(op.equals("loginFill"))d.put("captchaCode",captchaCode);
        if(op.equals("password")||op.equals("latePassword")){d.put("adminPassword",job.getString("adminPassword"));d.put("newPassword",job.getString("newPassword"));if(op.equals("latePassword")){d.put("admin",job.getString("admin"));d.put("latePasswordAuthorized",deferredPassword&&!resumeAfterLogin&&!latePasswordAttempted);}}
        if(op.startsWith("wan")){String wanPolicy=job.getJSONObject("modelUpdate").getString("wanPolicy");d.put("maxprintWan",!"named-apply".equals(wanPolicy));d.put("voipInternet","voip-internet".equals(wanPolicy));d.put("vlan",job.getString("vlan"));d.put("pppoeUser",job.getString("pppoeUser"));d.put("wanBefore",wanBefore);d.put("wanSnapshotKnown",wanSnapshotKnown);d.put("resumeAfterWan",resumeAfterWan);d.put("wanTried",wanTried);if(op.equals("wan")||op.equals("wanUpdate"))d.put("pppoePassword",job.getString("pppoePassword"));if(op.startsWith("wanUpdate"))d.put("wanUpdateId",newWan);}
        if(op.equals("radioCheck"))d.put("band",radioIndex());
        if(op.startsWith("wifi")){d.put("vsol323Wifi","vsol-323h".equals(job.optString("modelKey")));d.put("maxprintWifi","global-selector-preserve".equals(job.getJSONObject("modelUpdate").getString("wifiPolicy")));d.put("band",radioIndex());d.put("ssid",job.getString("ssid"));}
        if(op.startsWith("security")){d.put("band",radioIndex());d.put("wifiPassword",job.getString("wifiPassword"));}
        if(op.startsWith("wanDelete")){d.put("originalWan",originalWan);d.put("newWan",newWan);}
        if(op.equals("firewall")||op.equals("remote")){d.put("remoteAuthorized",remoteRequested);d.put("firewallConfirmed",firewallConfirmed);}
        if(op.equals("save"))d.put("saveAuthorized",saveRequested);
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
                    JSONObject response=new JSONObject(raw);String code=response.optString("code");
                    if(scanActive){String fields=response.optString("fields");if(!fields.matches("[A-Za-z0-9_:, |/áéíóúãõçA-Z .-]{0,1200}"))fields="Estrutura não reconhecida";scanNext(fields.isEmpty()?"Sem estrutura reconhecida":fields);return;}
                    if(op.equals("loginProof")){
                        if(!"authenticated".equals(code)){stop("login_proof","Página autenticada da MAXPRINT não confirmada; nenhuma gravação será repetida.");return;}
                        maxLoginAuthenticated();return;
                    }
                    if(op.equals("radioCheck")){
                        if(!radioSelecting||!code.equals("radio_confirmed")){
                            if(code.equals("wan_already_matches")&&deferredPassword){stop(code,"WAN com usuário e VLAN correspondentes já existe. Retome sem regravar, após confirmar as credenciais do cadastro.");return;}
                    if(!code.matches("[a-zA-Z0-9_]{1,64}"))code="band_selection";
                            stop(code,"Rádio não confirmado após seleção pelo menu original. Nenhum envio Wi-Fi.");return;
                        }
                        radioSelecting=false;
                        if(operation.startsWith("security")){
                            // The original menu redirects to WLAN Basic; only then
                            // visit the security page for that selected radio.
                            handler.removeCallbacks(timeout);handler.postDelayed(timeout,25000);
                            web.loadUrl("http://"+ip+path(operation));return;
                        }
                        evaluate(operation);return;
                    }
                    if(op.equals("remoteAudit")){
                        if(!code.equals("remote_audit")||!(response.opt("lan") instanceof Boolean)||!(response.opt("wan") instanceof Boolean)){
                            stop("remote_audit","Não foi possível ler o estado do HTTP remoto. Nenhuma nova gravação.");return;
                        }
                        boolean lan=response.optBoolean("lan"),wan=response.optBoolean("wan");
                        String port=response.optString("port");
                        if(!port.matches("[0-9]{1,5}|unknown"))port="unknown";
                        String detail="HTTP LAN: "+(lan?"ligado":"desligado")+"; HTTP WAN: "+(wan?"ligado":"desligado")+"; porta WAN: "+port+". Nenhuma nova gravação remota.";
                        if(remoteRequested){
                            if(!firewallConfirmed){stop("remote_prerequisite",detail+" Firewall baixo ainda não confirmado.");return;}
                            if(lan&&wan&&"8080".equals(port)){remoteConfirmed=true;mark("done",detail+" Configuração já confirmada.");startSave();return;}
                            if(remoteWriteAttempted){stop("remote_readback",detail+" Não haverá novo envio.");return;}
                            // The user explicitly authorized this isolated bench operation.
                            // A single correction is allowed after confirming the prerequisite.
                            load("remote",path("remote"),"prepare");return;
                        }
                        if(wan){stop("remote_wan_enabled",detail+" Salvamento bloqueado até revisão do acesso WAN.");return;}
                        mark("cancelled",detail+" Etapa opcional não solicitada.");states[15]="cancelled";messages[15]="Sem alteração de firewall.";
                        startSave();return;
                    }
                    if(op.equals("wanSnapshot")){
                        JSONArray options=response.optJSONArray("options");wanSnapshotKnown=options!=null&&options.length()<=32;
                        if(wanSnapshotKnown){for(int i=0;i<options.length();i++){String opt=options.optString(i);if(!opt.matches("[A-Za-z0-9_.-]{1,64}")){wanSnapshotKnown=false;break;}wanBefore.put(opt);}}
                        if(code.equals("wan_candidate")&&response.optString("candidate").matches("[A-Za-z0-9_.-]{1,64}"))originalWan=response.optString("candidate");
                        else if(deleteRequested){states[11]="cancelled";messages[11]="WAN original não identificada sem ambiguidade; não será removida.";}
                        load("wan",path("wan"),"prepare");return;
                    }
                    if(op.equals("wanDeletePlan")){
                        if(code.equals("wan_delete_ready")&&response.optString("candidate").matches("[A-Za-z0-9_.-]{1,64}")&&!response.optString("candidate").equals(originalWan)){newWan=response.optString("candidate");load("wanDelete",path("wanDelete"),"prepare");return;}
                        mark("cancelled","Identidade da WAN original/nova não confirmada; sem exclusão.");current=8;load("wifi",path("wifi"),"prepare");return;
                    }
                    if(code.equals("wan_selected")){
                        if(++wanSelection>(resumeAfterWan?8:1)){stop(code,"Seleção não confirmada; não será repetida.");return;}
                        if(code.equals("wan_selected")&&resumeAfterWan){
                            String candidate=response.optString("candidate");
                            if(!candidate.matches("[A-Za-z0-9_.-]{1,64}")){stop("wan_readback","Identidade da WAN não confirmada.");return;}
                            wanTried.put(candidate);
                        }
                        handler.removeCallbacks(timeout);handler.postDelayed(timeout,25000);
                        final int nav=activeNavigation,gen=generation;
                        handler.postDelayed(()->{if(!finished&&!processing&&generation==gen&&activeNavigation==nav)loaded(web.getUrl());},950);
                        return;
                    }
                    if("captcha_image".equals(code)&&op.equals("loginPrepare")&&!manualCaptchaOnly){
                        readLocalCaptcha(response.optString("image"),response.optInt("length",0));return;
                    }
                    if("captcha_ready".equals(code)&&!manualCaptchaOnly){
                        captchaCode="";autoLoginInFlight=true;
                        mark("running","Código de verificação lido localmente. Autenticando…");operation="loginSend";evaluate("loginSend");return;
                    }
                    if("captcha".equals(code)||"captcha_empty".equals(code)){manualCaptcha();return;}
                    if("submitted".equals(code)){
                        if(op.equals("wanUpdate")){String candidate=response.optString("candidate");if(!candidate.matches("[A-Za-z0-9_.-]{1,64}")){stop("wan_identity","Identidade da WAN não confirmada.");return;}newWan=candidate;}
                        if(op.equals("latePassword"))latePasswordAttempted=true;
                        phase="response";operation=op;submittedFromNav=navAtEval;
                        if(!op.equals("loginSend"))changed=true;
                        mark("running","Envio solicitado. Aguardando resposta da ONT…");return;
                    }
                    if("verified".equals(code)){handler.removeCallbacks(timeout);verified();return;}
                    if(code.equals("wan_voice_exists")){stop(code,"WAN de voz e Internet já existe. Retome após WAN com o mesmo cadastro, sem criar outra conexão.");return;}
                    if(code.equals("wan_already_matches")&&deferredPassword){stop(code,"WAN com usuário e VLAN correspondentes já existe. Retome sem regravar, após confirmar as credenciais do cadastro.");return;}
                    if(!code.matches("[a-zA-Z0-9_]{1,64}"))code="invalid_response";
                    stop(code,"Formulário ou leitura não confirmado. Nenhum novo envio automático.");
                }catch(Exception e){stop("invalid_response","Resposta do formulário inválida.");}
            });
        }catch(Exception e){processing=false;stop("script","Falha interna na preparação.");}
    }
    private void manualCaptcha(){
        processing=false;handler.removeCallbacks(timeout);waitingCaptcha=true;manualCaptchaOnly=true;autoLoginInFlight=false;captchaCode="";
        mark("running","Leitura automática não confirmada. Digite apenas o código de verificação exibido.");
        action.setText("Enviar código e continuar");action.setVisibility(android.view.View.VISIBLE);
        action.setOnClickListener(v->{if(!waitingCaptcha)return;waitingCaptcha=false;action.setVisibility(android.view.View.GONE);operation="loginSend";evaluate("loginSend");});
    }
    private void fallbackLogin(){
        if(finished)return;autoLoginInFlight=false;
        load("loginPrepare","/admin/login.asp","prepare");
        manualCaptchaOnly=true;
    }
    private void readLocalCaptcha(String image,int length){
        if(image.isEmpty()||image.length()>180000){manualCaptcha();return;}
        final Bitmap bitmap;
        try{byte[] bytes=Base64.decode(image,Base64.DEFAULT);bitmap=BitmapFactory.decodeByteArray(bytes,0,bytes.length);}
        catch(Exception e){manualCaptcha();return;}
        if(bitmap==null||bitmap.getWidth()>1000||bitmap.getHeight()>400){manualCaptcha();return;}
        processing=true;handler.removeCallbacks(timeout);final int gen=++generation;
        mark("running","Lendo imagem de verificação no aparelho…");
        handler.postDelayed(()->{if(!finished&&processing&&gen==generation){generation++;manualCaptcha();}},12000);
        try{
            if(recognizer==null)recognizer=TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
            recognizer.process(InputImage.fromBitmap(bitmap,0)).addOnSuccessListener(this,text->{
                if(finished||gen!=generation)return;
                processing=false;String candidate=text.getText().trim().replaceAll("\\s+","");
                if(!candidate.matches("[A-Za-z0-9]{4,8}")||(length>=4&&length<=8&&candidate.length()!=length)){manualCaptcha();return;}
                captchaCode=candidate;evaluate("loginFill");
            }).addOnFailureListener(this,error->{if(!finished&&gen==generation)manualCaptcha();})
            .addOnCompleteListener(task->bitmap.recycle());
        }catch(Exception e){bitmap.recycle();manualCaptcha();}
    }
    private void verified(){
        mark("done",current==3&&resumeAfterWan?"Retomada: WAN existente conferida. Nenhuma nova gravação.":"Parâmetros conferidos na leitura posterior.");
        switch(current){
            case 3: if(wanOnly){startSave();break;} if(deleteRequested&&!originalWan.isEmpty()){current=11;load("wanDeletePlan",path("wanDeletePlan"),"prepare");}
                else{if(!deleteRequested){states[11]="cancelled";messages[11]=resumeAfterWan?"Retomada: nenhuma WAN será removida.":"Exclusão não autorizada.";}current=8;load("wifi",path("wifi"),"prepare");}break;
            case 11: current=8;load("wifi",path("wifi"),"prepare");break;
            case 4: current=5;load("security",path("security"),"prepare");break;
            case 5: finishCore();break;
            case 7: states[6]="done";messages[6]="LAN confirmada no novo endereço.";current=4;load("wifi",path("wifi"),"prepare");break;
            case 8: current=9;load("security",path("security"),"prepare");break;
            case 9: current=6;load("lan",path("lan"),"prepare");break;
            case 14: remoteConfirmed=true;startSave();break;
            case 15: firewallConfirmed=true;current=14;load("remoteAudit",path("remoteAudit"),"verify");break;
            case 13:
                if(wanOnly){states[10]="done";messages[10]="Salvamento solicitado; WAN conferida após reconexão. Persistência após reset não testada.";complete("Atualização WAN concluída");return;}
                if(preSaveReadback){
                    int[] coreSteps={3,6,4,5,8,9};
                    if(finalIndex<coreSteps.length){int i=coreSteps[finalIndex];states[i]="done";messages[i]="Retomada: valores existentes conferidos, sem nova gravação.";if(i==6){states[7]="done";messages[7]="Novo IP confirmado por sessão e leitura LAN.";}}
                    finalIndex++;
                    if(finalIndex<finalOps.length){load(finalOps[finalIndex],path(finalOps[finalIndex]),"verify");return;}
                    preSaveReadback=false;states[13]="done";messages[13]="WAN, LAN e ambas as bandas confirmadas no novo IP antes do salvamento.";
                    if(remoteRequested){startBenchFirewall();}else{current=14;load("remoteAudit",path("remoteAudit"),"verify");}return;
                }
                finalIndex++;if(finalIndex<finalOps.length)load(finalOps[finalIndex],path(finalOps[finalIndex]),"verify");else if(remoteRequested&&finalIndex<finalOps.length+2){String f=finalIndex==finalOps.length?"firewallVerify":"remoteVerify";load(f,path(f),"verify");}else{states[10]="done";messages[10]="Botão salvar atual como padrão acionado; parâmetros conferidos após reconexão. Reinício e padrão de futuros resets não comprovados isoladamente.";complete("Leituras finais concluídas.");}break;
            default: stop("sequence","Etapa inesperada.");
        }
    }
    private void finishCore(){
        if(remoteRequested){startBenchFirewall();}else{current=14;load("remoteAudit",path("remoteAudit"),"verify");}
    }
    private void startBenchFirewall(){
        firewallConfirmed=false;remoteConfirmed=false;current=15;
        load("firewall",path("firewall"),"prepare");
    }
    private void startSave(){
        if(remoteRequested&&(!firewallConfirmed||!remoteConfirmed)){stop("bench_not_confirmed","Firewall e HTTP remoto precisam estar confirmados antes do salvamento.");return;}
        if(deferredPassword&&!resumeAfterLogin&&!latePasswordConfirmed){
            if(latePasswordAttempted){stop("late_password_unconfirmed","Nova senha MAXPRINT ainda não confirmada; salvamento bloqueado.");return;}
            current=1;load("latePassword",path("latePassword"),"prepare");return;
        }
        current=10;
        if(saveRequested){load("save",path("save"),"prepare");}
        else{states[10]="cancelled";messages[10]="Salvamento como padrão não autorizado.";complete("Configuração lida; padrão não alterado.");}
    }
    private String fiveSsid(){return job.optString("ssid")+"_5G";}
    private String knownWifiSsid(){
        try{WifiInfo info=((WifiManager)getApplicationContext().getSystemService(WIFI_SERVICE)).getConnectionInfo();String name=info.getSSID();if(name==null||name.equals("<unknown ssid>"))return "";return name.startsWith("\"")&&name.endsWith("\"")?name.substring(1,name.length()-1):name;}catch(Exception ignored){return "";}
    }
    private boolean onExpectedWifi(){
        try{
            WifiManager manager=(WifiManager)getApplicationContext().getSystemService(WIFI_SERVICE);
            WifiInfo info=manager.getConnectionInfo();
            String ssid=info.getSSID();
            if(ssid==null)return false;
            if(ssid.startsWith("\"")&&ssid.endsWith("\""))ssid=ssid.substring(1,ssid.length()-1);
            if(!fiveSsid().equals(ssid)||info.getFrequency()<4900)return false;
            return hasTargetSubnet();
        }catch(Exception e){return false;}
    }
    private boolean hasTargetSubnet(){
        try{
            String prefix=ip.substring(0,ip.lastIndexOf('.')+1);
            for(Network n:cm.getAllNetworks()){
                NetworkCapabilities caps=cm.getNetworkCapabilities(n);
                if(caps==null||!caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)||!caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN))continue;
                LinkProperties links=cm.getLinkProperties(n);if(links==null)continue;
                for(LinkAddress la:links.getLinkAddresses()){
                    String address=la.getAddress().getHostAddress();
                    if(address.startsWith(prefix)&&!address.equals(ip))return true;
                }
            }
        }catch(Exception ignored){}
        return false;
    }
    private void hideReconnect(){
        handler.removeCallbacks(reconnectPoll);
        if(reconnectInfo!=null){reconnectInfo.setText("");reconnectInfo.setVisibility(android.view.View.GONE);}
        if(wifiSettings!=null)wifiSettings.setVisibility(android.view.View.GONE);
    }
    private void continueReconnect(){
        if(!waitingReconnect||finished)return;
        if(!hasTargetSubnet()||!bindWifi()){
            mark("running","Aguardando Wi-Fi e endereço IPv4 da ONT; confira a conexão antes de continuar.");return;
        }
        hideReconnect();load("loginPrepare","/admin/login.asp","prepare");
    }
    private void offerReconnect(boolean useFive,String text){
        waitingReconnect=true;reconnectExpected5=useFive;
        mark("running",text);
        if(useFive){
            // Password shown only temporarily; never in logs or history. Screenshots explicitly allowed.
            reconnectInfo.setText("Conecte à rede: "+fiveSsid()+"\nSenha Wi-Fi: "+job.optString("wifiPassword")+"\nAguarde o novo endereço IP e volte ao CONFIGURE.");
        }else reconnectInfo.setText("Reconecte à mesma rede Wi-Fi atual da ONT e retorne.");
        reconnectInfo.setVisibility(android.view.View.VISIBLE);wifiSettings.setVisibility(android.view.View.VISIBLE);
        action.setText(useFive?"Já estou conectado à rede 5 GHz":"Já reconectei — continuar");action.setVisibility(android.view.View.VISIBLE);
        action.setOnClickListener(v->{
            if(!waitingReconnect||finished)return;
            if(useFive&&!onExpectedWifi()){
                if(!knownWifiSsid().isEmpty()){mark("running","A rede 5 GHz ou o novo endereço IP ainda não foi confirmado. Confira o Wi-Fi e aguarde.");return;}
                // Android can redact SSID when permission/location is off. Manual fallback is explicit.
                new android.app.AlertDialog.Builder(this).setTitle("Confirmar rede 5 GHz")
                    .setMessage("Confirme que o celular está conectado a "+fiveSsid()+". O Android não confirmou o SSID automaticamente.")
                    .setNegativeButton("Voltar",null).setPositiveButton("Confirmo",(d,w)->continueReconnect()).show();
            }else continueReconnect();
        });
        if(useFive&&checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},781);
        }
        handler.removeCallbacks(reconnectPoll);handler.postDelayed(reconnectPoll,1000);
    }
    private void pauseWifi(){
        reconnectOp=operation.endsWith("Verify")?operation:operation+"Verify";
        generation++;processing=false;handler.removeCallbacks(timeout);web.stopLoading();
        offerReconnect(ip.equals("192.168.200.254"),"Wi-Fi pode ter mudado. Reconecte para confirmar por leitura; a gravação não será repetida.");
    }
    private void finishMaxprintSave(){
        if(!deferredPassword||!saveRequested||current!=10||!operation.equals("save")||!phase.equals("response")||(!resumeAfterLogin&&!latePasswordConfirmed)){
            stop("save_sequence","Salvamento fora da sequência autorizada.");return;
        }
        mark("done","Salvamento como padrão enviado; resposta da ONT recebida. Sem validação pós-salvamento.");
        if(!"done".equals(states[13])){states[13]="cancelled";messages[13]="Dispensada após salvar, conforme procedimento MAXPRINT.";}
        complete("Configuração concluída");
    }
    private void pauseReboot(){
        generation++;processing=false;handler.removeCallbacks(timeout);web.stopLoading();
        mark("running","Salvamento solicitado; resultado ainda não comprovado. Aguarde a ONT e reconecte ao Wi-Fi.");
        current=13;reconnectAutoNotBefore=android.os.SystemClock.elapsedRealtime()+10000;
        offerReconnect(!wanOnly,wanOnly?"Reconecte à mesma rede Wi-Fi para conferir a WAN.":"Após reconectar à rede 5 GHz, faremos login e leitura final dos parâmetros.");
    }
    private void complete(String message){
        finished=true;generation++;handler.removeCallbacks(timeout);waitingCaptcha=false;waitingReconnect=false;hideReconnect();
        action.setVisibility(android.view.View.GONE);web.stopLoading();web.setVisibility(android.view.View.GONE);
        job=null;exit.setText("Encerrar e salvar relatório");show();title.setText(message);
    }
    private void pauseReconnect(boolean lan){
        if(finished)return;generation++;processing=false;handler.removeCallbacks(timeout);web.stopLoading();
        mark("running","A alteração de LAN pode ter ocorrido; resultado ainda desconhecido.");
        current=7;ip="192.168.200.254";
        offerReconnect(true,"LAN alterada: conecte agora à rede 5 GHz configurada. O CONFIGURE continuará automaticamente quando o Android confirmar a rede e o novo IP.");
    }
    @Override protected void onResume(){super.onResume();foreground=true;if(waitingReconnect){handler.removeCallbacks(reconnectPoll);handler.post(reconnectPoll);}}
    @Override protected void onPause(){foreground=false;super.onPause();}
    private void stop(String code,String message){
        if(finished)return;finished=true;scanActive=false;generation++;processing=false;waitingCaptcha=false;waitingReconnect=false;
        handler.removeCallbacks(timeout);hideReconnect();action.setVisibility(android.view.View.GONE);if(web!=null)web.stopLoading();
        if(web!=null)web.setVisibility(android.view.View.GONE);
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
        handler.removeCallbacksAndMessages(null);if(recognizer!=null)recognizer.close();job=null;if(web!=null){web.stopLoading();web.destroy();}
        CookieManager.getInstance().removeAllCookies(null);
        if(bound&&cm!=null)try{cm.bindProcessToNetwork(previousNetwork);}catch(Exception ignored){}
        super.onDestroy();
    }
}
