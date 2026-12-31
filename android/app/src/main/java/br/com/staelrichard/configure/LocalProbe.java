package br.com.staelrichard.configure;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import org.json.JSONObject;
import java.net.HttpURLConnection;
import java.net.Proxy;
import java.net.SocketTimeoutException;
import java.net.URL;

final class LocalProbe {
    static boolean allowed(String ip) {
        return "192.168.1.1".equals(ip) || "192.168.10.1".equals(ip) || "192.168.200.254".equals(ip);
    }
    static JSONObject result(String kind) {
        JSONObject out = new JSONObject();
        try { out.put("kind",kind); } catch (Exception ignored) {}
        return out;
    }
    static JSONObject run(Context context, String ip) {
        if (!allowed(ip)) return result("error");
        HttpURLConnection connection = null;
        try {
            ConnectivityManager cm = context.getSystemService(ConnectivityManager.class);
            Network wifi = null;
            for (Network network : cm.getAllNetworks()) {
                NetworkCapabilities caps = cm.getNetworkCapabilities(network);
                if (caps != null && caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                        && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)) {
                    if (wifi != null && !wifi.equals(network)) return result("ambiguous_wifi");
                    wifi = network;
                }
            }
            if (wifi == null) return result("no_wifi");
            connection = (HttpURLConnection) wifi.openConnection(new URL("http://" + ip + "/"), Proxy.NO_PROXY);
            connection.setRequestMethod("GET");
            connection.setInstanceFollowRedirects(false);
            connection.setUseCaches(false);
            connection.setConnectTimeout(5000);
            connection.setReadTimeout(5000);
            connection.setRequestProperty("Accept", "text/html");
            connection.setRequestProperty("Cache-Control", "no-store");
            int status = connection.getResponseCode();
            if (status < 100 || status > 599) return result("error");
            String location = connection.getHeaderField("Location");
            boolean loginRedirect = status >= 300 && status < 400 &&
                ("/admin/login.asp".equals(location) || ("http://" + ip + "/admin/login.asp").equals(location)
                 || "/mobile/login_mobile.asp".equals(location) || ("http://" + ip + "/mobile/login_mobile.asp").equals(location));
            JSONObject out = result("http");
            out.put("status",status);
            out.put("loginRedirect",loginRedirect);
            return out;
        } catch (SocketTimeoutException e) { return result("timeout"); }
          catch (Exception e) { return result("error"); }
        finally { if (connection != null) connection.disconnect(); }
    }
}
