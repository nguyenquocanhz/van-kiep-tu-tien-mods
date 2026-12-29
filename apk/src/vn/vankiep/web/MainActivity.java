package vn.vankiep.web;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayDeque;
import org.json.JSONObject;

/** Khung mở trang web game. Save và mod nằm trong kho dữ liệu của app, tách khỏi Chrome. */
public class MainActivity extends Activity {
    private static final String MAY_CHU = "van-kiep-tu-tien.vuhaiquan2k1.workers.dev";
    private static final String TRANG = "https://" + MAY_CHU + "/";
    private static final int CHON_TEP = 1;
    private static final int LUU_TEP = 2;
    private static final int CHON_SAO_LUU = 3;
    private static final int SAO_LUU_MAX = 64 << 20; // tệp lưu thật chỉ vài trăm KB tới vài MB

    private static final class Tep {
        final String ten, loai;
        final byte[] noiDung;
        Tep(String ten, String loai, byte[] noiDung) { this.ten = ten; this.loai = loai; this.noiDung = noiDung; }
    }

    private WebView web;
    private ValueCallback<Uri[]> choTep;
    private final ArrayDeque<Tep> choLuu = new ArrayDeque<>();
    private boolean dangNap, xoaLichSu;
    private String choSaoLuu; // bản sao lưu người chơi đã đồng ý nạp, chờ game mở xong

    @Override protected void onCreate(Bundle cu) {
        super.onCreate(cu);
        taoWeb();
        napMod();
        if (cu == null) nhanTep(getIntent());
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); nhanTep(i); }

    /** Trang nhỏ cùng nguồn với game, ghi mod nhúng sẵn vào kho mod rồi gọi VanKiepWeb.xong. */
    private void napMod() {
        String trang;
        try (InputStream i = getAssets().open("nap.html")) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
            trang = o.toString("UTF-8");
        } catch (IOException e) { web.loadUrl(TRANG); return; }
        dangNap = true;
        web.loadDataWithBaseURL(TRANG + "nap-mod", trang, "text/html", "utf-8", null);
    }

    private final class CauNap {
        @JavascriptInterface public void xong(String loi) {
            runOnUiThread(() -> {
                if (!dangNap) return;
                dangNap = false;
                if (!loi.isEmpty()) bao("Chưa nạp được mod có sẵn (" + loi + "). Mở lại app để thử lại.");
                xoaLichSu = true;
                web.loadUrl(TRANG);
            });
        }

        @JavascriptInterface public void saoLuuXong(String loi) {
            runOnUiThread(() -> {
                if (choSaoLuu == null) return;
                choSaoLuu = null;
                hop("Nạp bản sao lưu", loi.isEmpty() ? "Đã nạp xong, kiếp trong bản sao lưu đang mở." : loi);
            });
        }
    }

    // ---- Nạp bản sao lưu kiếp (.vkt của mục Lưu tiến trình trong game) ----

    private void chonSaoLuu() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
        try { startActivityForResult(i, CHON_SAO_LUU); }
        catch (ActivityNotFoundException e) { bao("Máy không có trình chọn tệp."); }
    }

    /** Tệp được mở bằng app hoặc chia sẻ sang app từ Zalo, Drive, trình quản lý tệp. */
    @SuppressWarnings("deprecation")
    private void nhanTep(Intent i) {
        if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        Uri u = Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData()
            : Intent.ACTION_SEND.equals(i.getAction()) ? (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM) : null;
        if (u != null) docSaoLuu(u);
    }

    private void docSaoLuu(Uri u) {
        // Chỉ nhận tệp ứng dụng khác chia sẻ, không đọc đường dẫn thẳng vào kho riêng của app
        if (!"content".equals(u.getScheme()) || getPackageName().equals(u.getAuthority())) { bao("Không đọc được tệp này."); return; }
        new Thread(() -> {
            String ten = "bản sao lưu", chu = null, loi = null;
            try (Cursor c = getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
                if (c != null && c.moveToFirst() && c.getString(0) != null) ten = c.getString(0);
            } catch (Exception e) { /* thiếu tên thì dùng tên chung */ }
            try (InputStream i = getContentResolver().openInputStream(u)) {
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                byte[] b = new byte[16384];
                for (int n; (n = i.read(b)) > 0; ) {
                    o.write(b, 0, n);
                    if (o.size() > SAO_LUU_MAX) throw new IOException("tệp quá lớn, không phải bản lưu của game");
                }
                chu = o.toString("UTF-8");
            } catch (Exception e) { loi = "Không đọc được tệp: " + e.getMessage(); }
            String t = ten, c = chu, l = loi;
            runOnUiThread(() -> { if (l != null) hop("Nạp bản sao lưu", l); else hoiNap(t, c); });
        }).start();
    }

    private void hoiNap(String ten, String chu) {
        if (isFinishing()) return;
        new AlertDialog.Builder(this).setTitle("Nạp bản sao lưu")
            .setMessage("Nạp \"" + ten + "\" sẽ thay toàn bộ tiến trình hiện tại, gồm kiếp đang chơi và mọi thứ mang qua các kiếp. Muốn giữ thì vào Cấu hình trong game, bấm Lưu tiến trình trước.")
            .setPositiveButton("Nạp", (d, n) -> { choSaoLuu = chu; bao("Đang nạp bản sao lưu…"); dayVaoGame(); })
            .setNegativeButton("Thôi", null).show();
    }

    /** Game tự kiểm tệp, giữ nguyên tiến trình cũ nếu tệp hỏng và trả lý do. Trang chưa mở xong thì onPageFinished gọi lại. */
    private void dayVaoGame() {
        String u = web.getUrl();
        if (choSaoLuu == null || dangNap || u == null || !u.startsWith(TRANG)) return;
        web.evaluateJavascript(NAP_JS.replace("$TEP", JSONObject.quote(choSaoLuu)), null);
    }

    private static final String NAP_JS = "(() => { if (window.__vkwNap) return; window.__vkwNap = true;"
        + "const xong = (l) => { window.__vkwNap = false; VanKiepWeb.saoLuuXong(l); }; const tep = $TEP; const het = Date.now() + 90000;"
        + "const thu = () => { const t = window.tuTien;"
        + "if (!t || t.phase !== 'ready') return Date.now() > het ? xong('Game chưa mở xong nên chưa nạp được. Đợi vào game rồi nạp lại.') : void setTimeout(thu, 400);"
        + "try { const l = t.game.importSave(tep); if (l) t.game.dismissSaveWarning(); xong(l || ''); } catch (e) { xong('Không nạp được: ' + (e && e.message || e)); } };"
        + "thu(); })()";

    private void hop(String tieuDe, String chu) {
        if (!isFinishing()) new AlertDialog.Builder(this).setTitle(tieuDe).setMessage(chu).setPositiveButton("Đóng", null).show();
    }

    private void taoWeb() {
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0xEF, 0xE8, 0xD4));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // localStorage và IndexedDB: save, mod
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100); // cỡ chữ chỉnh trong game
        // Hai cầu nối game đã biết gọi sẵn: lưu tệp ra máy và xoay màn hình
        web.addJavascriptInterface(new CauLuuTep(), "TuTienAndroid");
        web.addJavascriptInterface(new CauManHinh(), "TuTienAndroidScreen");
        web.addJavascriptInterface(new CauNap(), "VanKiepWeb");
        web.setWebViewClient(new Khach());
        web.setWebChromeClient(new KhungTrinhDuyet());
        web.setDownloadListener((url, ua, cd, mime, dai) -> moNgoai(Uri.parse(url)));
        setContentView(web);
    }

    private void moNgoai(Uri u) {
        if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme()) && !"mailto".equals(u.getScheme())) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
        catch (ActivityNotFoundException e) { bao("Máy không có ứng dụng mở được liên kết này."); }
    }

    private void bao(String chu) { Toast.makeText(this, chu, Toast.LENGTH_LONG).show(); }

    private final class Khach extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if ("https".equals(u.getScheme()) && MAY_CHU.equals(u.getHost())) return false;
            if (r.isForMainFrame()) moNgoai(u);
            return true;
        }

        // Bỏ trang nạp mod khỏi lịch sử để nút lùi không quay về đó
        @Override public void onPageFinished(WebView v, String url) {
            if (xoaLichSu && url.startsWith(TRANG) && !url.endsWith("nap-mod")) { xoaLichSu = false; v.clearHistory(); }
            dayVaoGame();
        }

        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (!r.isForMainFrame()) return;
            String trang = "<meta name=viewport content='width=device-width'><body style='background:#efe8d4;color:#333;font:16px serif;text-align:center;padding-top:35vh'>"
                + "<p>Chưa vào được game. Kiểm tra mạng rồi thử lại.</p><p><a style='color:#8c1c1c;font-weight:bold' href='" + TRANG + "'>Thử lại</a></p>";
            v.loadDataWithBaseURL(TRANG, trang, "text/html", "utf-8", TRANG);
        }

        // Máy thiếu bộ nhớ thì Android tắt tiến trình vẽ trang: dựng lại thay vì để app văng
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            choTep = null;
            taoWeb(); // thay khung cũ ra khỏi màn hình trước rồi mới hủy
            v.destroy();
            web.loadUrl(TRANG);
            bao("Trang game vừa bị tắt nên được mở lại từ lần lưu gần nhất.");
            return true;
        }
    }

    private final class KhungTrinhDuyet extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (choTep != null) choTep.onReceiveValue(null);
            choTep = cb;
            // Không lọc loại tệp: nhiều máy làm mờ .vkt / .js nếu lọc
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*")
                .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try { startActivityForResult(i, CHON_TEP); }
            catch (ActivityNotFoundException e) { choTep = null; bao("Máy không có trình chọn tệp."); return false; }
            return true;
        }
    }

    private final class CauLuuTep {
        @JavascriptInterface public void saveFile(String ten, String loai, String base64) {
            byte[] b = Base64.decode(base64, Base64.DEFAULT);
            String l = loai == null || loai.isEmpty() ? "application/octet-stream" : loai;
            runOnUiThread(() -> {
                choLuu.add(new Tep(ten, l, b));
                if (choLuu.size() == 1) hoiChoLuu();
            });
        }
    }

    private void hoiChoLuu() {
        Tep t = choLuu.peek();
        if (t == null) return;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(t.loai).putExtra(Intent.EXTRA_TITLE, t.ten);
        try { startActivityForResult(i, LUU_TEP); }
        catch (ActivityNotFoundException e) { choLuu.clear(); bao("Máy không có trình lưu tệp."); }
    }

    private final class CauManHinh {
        @JavascriptInterface public boolean setOrientation(String kieu) {
            int k = "landscape".equals(kieu) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                : "portrait".equals(kieu) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
                : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED;
            runOnUiThread(() -> setRequestedOrientation(k));
            return true;
        }
    }

    @Override protected void onActivityResult(int ma, int kq, Intent d) {
        if (ma == CHON_SAO_LUU) {
            if (kq == RESULT_OK && d != null && d.getData() != null) docSaoLuu(d.getData());
        } else if (ma == CHON_TEP) {
            if (choTep == null) return;
            Uri[] ds = null;
            if (kq == RESULT_OK && d != null) {
                if (d.getClipData() != null) {
                    ds = new Uri[d.getClipData().getItemCount()];
                    for (int i = 0; i < ds.length; i++) ds[i] = d.getClipData().getItemAt(i).getUri();
                } else if (d.getData() != null) ds = new Uri[] { d.getData() };
            }
            choTep.onReceiveValue(ds);
            choTep = null;
        } else if (ma == LUU_TEP) {
            Tep t = choLuu.poll();
            if (t == null) { if (kq == RESULT_OK) bao("Chưa lưu được tệp, hãy lưu lại."); return; }
            if (kq == RESULT_OK && d != null && d.getData() != null) {
                Uri u = d.getData();
                new Thread(() -> {
                    String chu;
                    try (OutputStream o = getContentResolver().openOutputStream(u, "wt")) { o.write(t.noiDung); chu = "Đã lưu " + t.ten; }
                    catch (Exception e) { chu = "Không lưu được tệp: " + e.getMessage(); }
                    String c = chu;
                    runOnUiThread(() -> bao(c));
                }).start();
            }
            hoiChoLuu();
        }
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) { web.goBack(); return; }
        new AlertDialog.Builder(this).setTitle("Vạn Kiếp Tu Tiên")
            .setItems(new String[] { "Nạp bản sao lưu kiếp", "Thoát game" }, (d, n) -> { if (n == 0) chonSaoLuu(); else finish(); })
            .setNegativeButton("Chơi tiếp", null).show();
    }

    @Override public void onWindowFocusChanged(boolean co) {
        super.onWindowFocusChanged(co);
        if (!co) return;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
