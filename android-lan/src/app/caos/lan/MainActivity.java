package app.caos.lan;

import android.app.Activity;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.WindowInsets;
import android.view.WindowManager;
import java.io.IOException;
import java.net.Inet4Address;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;
import org.json.JSONObject;
import fi.iki.elonen.NanoHTTPD;

public final class MainActivity extends Activity {
    private static final int PORT = 8787;
    private static final String HOST_PAGE = "file:///android_asset/lan/index.html";
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Map<String, Pending> pending = new ConcurrentHashMap<>();
    private final Semaphore slots = new Semaphore(24);
    private final AtomicLong sequence = new AtomicLong();
    private volatile String shareUrl = "";
    private WebView browser;
    private LanServer server;
    private String listeningIp = "";
    private boolean closed;

    private final Runnable monitor = new Runnable() {
        @Override public void run() {
            if (closed) return;
            bindWifi();
            ui.postDelayed(this, 2000);
        }
    };

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(0xff101312);
        getWindow().setNavigationBarColor(0xff101312);
        browser = new WebView(this);
        browser.setBackgroundColor(0xff101312);
        if (Build.VERSION.SDK_INT >= 30) {
            browser.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        browser.getSettings().setJavaScriptEnabled(true);
        browser.getSettings().setAllowFileAccess(false);
        browser.getSettings().setAllowContentAccess(false);
        browser.setWebChromeClient(new WebChromeClient());
        browser.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !HOST_PAGE.equals(request.getUrl().toString());
            }
        });
        browser.addJavascriptInterface(new Bridge(), "CaosHost");
        setContentView(browser);
        browser.loadUrl(HOST_PAGE);
        monitor.run();
    }

    private String wifiIp() {
        ConnectivityManager manager = getSystemService(ConnectivityManager.class);
        for (Network network : manager.getAllNetworks()) {
            NetworkCapabilities capabilities = manager.getNetworkCapabilities(network);
            LinkProperties properties = manager.getLinkProperties(network);
            if (capabilities == null || !capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || properties == null)
                continue;
            for (LinkAddress item : properties.getLinkAddresses()) {
                if (item.getAddress() instanceof Inet4Address && !item.getAddress().isLoopbackAddress())
                    return item.getAddress().getHostAddress();
            }
        }
        return "";
    }

    private void bindWifi() {
        String ip = wifiIp();
        if (ip.equals(listeningIp)) return;
        if (server != null) { server.stop(); server = null; }
        listeningIp = "";
        shareUrl = "";
        if (ip.isEmpty()) return;
        try {
            LanServer next = new LanServer(ip);
            next.start(6000, true);
            server = next;
            listeningIp = ip;
            shareUrl = "http://" + ip + ":" + PORT + "/";
        } catch (IOException ignored) {
            // The network may have changed while opening the socket. Retry on the next tick.
        }
    }

    @Override protected void onDestroy() {
        closed = true;
        ui.removeCallbacks(monitor);
        if (server != null) server.stop();
        for (Pending request : pending.values()) request.done.countDown();
        browser.removeJavascriptInterface("CaosHost");
        browser.destroy();
        super.onDestroy();
    }

    private static final class Pending {
        final CountDownLatch done = new CountDownLatch(1);
        volatile String body;
        volatile int status;
    }

    private final class Bridge {
        @JavascriptInterface public String address() { return shareUrl; }

        @JavascriptInterface public void share() {
            String url = shareUrl;
            if (url.isEmpty()) return;
            ui.post(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND)
                .setType("text/plain").putExtra(Intent.EXTRA_TEXT, "Sala do CAOS · mesmo Wi-Fi\n" + url), "Compartilhar sala")));
        }

        @JavascriptInterface public void reply(String id, int status, String body) {
            Pending request = pending.get(id);
            if (request == null) return;
            request.body = body;
            request.status = status;
            request.done.countDown();
        }
    }

    private final class LanServer extends NanoHTTPD {
        private final String origin;

        LanServer(String ip) {
            super(ip, PORT);
            origin = "http://" + ip + ":" + PORT;
        }

        private Response json(Response.IStatus status, String message) {
            return headers(newFixedLengthResponse(status, "application/json; charset=utf-8",
                "{\"error\":" + JSONObject.quote(message) + "}"));
        }

        private Response headers(Response response) {
            response.addHeader("Cache-Control", "no-store");
            response.addHeader("X-Content-Type-Options", "nosniff");
            return response;
        }

        @Override public Response serve(IHTTPSession session) {
            String uri = session.getUri();
            if (session.getMethod() == Method.GET) {
                String file, type;
                switch (uri) {
                    case "/": file = "index.html"; type = "text/html"; break;
                    case "/client.js": file = "client.js"; type = "application/javascript"; break;
                    case "/room.css": file = "room.css"; type = "text/css"; break;
                    default: return json(Response.Status.NOT_FOUND, "Página indisponível.");
                }
                try {
                    Response response = newChunkedResponse(Response.Status.OK, type + "; charset=utf-8", getAssets().open("lan/" + file));
                    response.addHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'");
                    return headers(response);
                } catch (IOException error) {
                    return json(Response.Status.NOT_FOUND, "Página indisponível.");
                }
            }
            if (session.getMethod() != Method.POST || !"/api".equals(uri))
                return json(Response.Status.NOT_FOUND, "Ação indisponível.");
            Map<String, String> requestHeaders = session.getHeaders();
            String from = requestHeaders.get("origin");
            String contentType = requestHeaders.get("content-type");
            if (from != null && !from.equals(origin))
                return json(Response.Status.FORBIDDEN, "Abra o endereço da sala diretamente no navegador.");
            if (contentType == null || !contentType.startsWith("application/json"))
                return json(Response.Status.BAD_REQUEST, "Pedido inválido.");
            try {
                long length = Long.parseLong(requestHeaders.getOrDefault("content-length", "0"));
                if (length < 1 || length > 4096) return json(Response.Status.BAD_REQUEST, "Pedido inválido.");
            } catch (NumberFormatException error) { return json(Response.Status.BAD_REQUEST, "Pedido inválido."); }
            if (!slots.tryAcquire()) return json(Response.Status.SERVICE_UNAVAILABLE, "Sala ocupada. Tente de novo.");
            String id = Long.toString(sequence.incrementAndGet());
            Pending request = new Pending();
            try {
                Map<String, String> payload = new HashMap<>();
                session.parseBody(payload);
                String body = payload.getOrDefault("postData", "");
                pending.put(id, request);
                ui.post(() -> {
                    if (!closed && pending.containsKey(id)) browser.evaluateJavascript(
                        "if(window.caosGuestRequest) window.caosGuestRequest(" + JSONObject.quote(id) + "," + JSONObject.quote(body) + ")", null);
                });
                if (request.done.await(4, TimeUnit.SECONDS) && request.body != null) {
                    Response.IStatus status = Response.Status.lookup(request.status);
                    return headers(newFixedLengthResponse(status == null ? Response.Status.BAD_REQUEST : status,
                        "application/json; charset=utf-8", request.body));
                }
                return json(Response.Status.SERVICE_UNAVAILABLE, "Confirme que o anfitrião está com o app aberto.");
            } catch (IOException | ResponseException error) {
                return json(Response.Status.BAD_REQUEST, "Pedido inválido.");
            } catch (InterruptedException error) {
                Thread.currentThread().interrupt();
                return json(Response.Status.SERVICE_UNAVAILABLE, "Sala indisponível.");
            } finally {
                pending.remove(id);
                slots.release();
            }
        }
    }
}
