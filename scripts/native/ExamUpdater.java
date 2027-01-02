package xyz.e20268686.finalexamhub;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

@CapacitorPlugin(name = "ExamUpdater")
public class ExamUpdater extends Plugin {
    private static final String PROXY_MANIFEST = "https://api.20268686.xyz/downloads/manifest/android.json";
    private static final String PROXY_RELEASE = "https://api.20268686.xyz/downloads/release/";
    private static final String RELEASES = "https://github.com/wengqidaifeng-code/final-exam-hub/releases/";

    private void fetch(String url, OutputStream out, int limit) throws Exception {
        HttpsURLConnection connection = (HttpsURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        connection.setUseCaches(false);
        try {
            if (connection.getResponseCode() != 200) throw new IOException("Release unavailable");
            try (InputStream stream = connection.getInputStream()) {
                byte[] bytes = new byte[32768];
                int count;
                while ((count = stream.read(bytes)) != -1) {
                    limit -= count;
                    if (limit < 0) throw new IOException("Size limit");
                    out.write(bytes, 0, count);
                }
            }
        } finally {
            connection.disconnect();
        }
    }

    private JSONObject latest() throws Exception {
        ByteArrayOutputStream data = new ByteArrayOutputStream();
        try {
            fetch(PROXY_MANIFEST, data, 8192);
        } catch (Exception primaryErr) {
            data.reset();
            fetch(RELEASES + "latest/download/android.json", data, 8192);
        }
        JSONObject info = new JSONObject(data.toString("UTF-8"));
        if (!info.getString("version").matches("[0-9]+\\.[0-9]+\\.[0-9]+")) throw new IOException("Version");
        return info;
    }

    private PackageInfo installed() throws Exception {
        return getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), PackageManager.GET_SIGNATURES);
    }

    @PluginMethod
    public void check(PluginCall call) {
        getBridge().execute(() -> {
            try {
                JSONObject info = latest();
                JSObject result = new JSObject();
                if (info.getInt("versionCode") > installed().versionCode)
                    result.put("version", info.getString("version"));
                call.resolve(result);
            } catch (Exception e) {
                call.reject("Update check failed", e);
            }
        });
    }

    @PluginMethod
    public void install(PluginCall call) {
        getBridge().execute(() -> {
            File file = new File(getContext().getCacheDir(), "client-update.apk");
            try {
                PackageManager pm = getContext().getPackageManager();
                PackageInfo current = installed();
                JSONObject info = latest();
                String version = info.getString("version");
                int code = info.getInt("versionCode");
                if (!version.equals(call.getString("version")) || code <= current.versionCode)
                    throw new IOException("Release changed");
                if (Build.VERSION.SDK_INT >= 26 && !pm.canRequestPackageInstalls()) {
                    Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + current.packageName));
                    getActivity().startActivity(settings);
                    JSObject result = new JSObject();
                    result.put("permission", true);
                    call.resolve(result);
                    return;
                }

                MessageDigest digest = MessageDigest.getInstance("SHA-256");
                String tag = "v" + version;
                String apkName = "Final-Exam-Hub_" + tag + "_android.apk";
                try (OutputStream out = new java.security.DigestOutputStream(new FileOutputStream(file), digest)) {
                    fetch(PROXY_RELEASE + tag + "/" + apkName, out, 256 * 1024 * 1024);
                } catch (Exception primaryErr) {
                    digest.reset();
                    try (OutputStream out = new java.security.DigestOutputStream(new FileOutputStream(file), digest)) {
                        fetch(RELEASES + "download/" + tag + "/" + apkName, out, 256 * 1024 * 1024);
                    }
                }
                StringBuilder hash = new StringBuilder();
                for (byte b : digest.digest()) hash.append(String.format("%02x", b & 255));
                if (!hash.toString().equals(info.getString("sha256"))) throw new IOException("Checksum");
                PackageInfo next = pm.getPackageArchiveInfo(file.getPath(), PackageManager.GET_SIGNATURES);
                if (next == null || !current.packageName.equals(next.packageName)
                    || next.versionCode != code || !version.equals(next.versionName)) throw new IOException("Package");
                if (current.signatures == null || current.signatures.length == 0
                    || !Arrays.equals(current.signatures, next.signatures)) {
                    file.delete();
                    call.reject("SIGNER_MISMATCH");
                    return;
                }
                Uri uri = FileProvider.getUriForFile(getContext(), current.packageName + ".fileprovider", file);
                Intent intent = new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(intent);
                JSObject result = new JSObject();
                result.put("permission", false);
                call.resolve(result);
            } catch (Exception e) {
                file.delete();
                call.reject("Install failed", e);
            }
        });
    }
}
