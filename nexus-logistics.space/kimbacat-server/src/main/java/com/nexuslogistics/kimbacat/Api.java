package com.nexuslogistics.kimbacat;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.Reader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/** Shared helpers for every KimbaCat servlet: JSON out, JSON in, outbound HTTP, classpath resources. */
public abstract class Api extends HttpServlet {
    public static final Gson GSON = new GsonBuilder().setPrettyPrinting().serializeNulls().disableHtmlEscaping().create();
    public static final long BOOT = System.currentTimeMillis();
    public static final int MAX_BODY = 64 * 1024;
    static final HttpClient HTTP = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    protected static void send(HttpServletResponse resp, int status, Object body) throws IOException {
        resp.setStatus(status);
        resp.setContentType("application/json");
        resp.setCharacterEncoding("UTF-8");
        resp.setHeader("Server", "KimbaCat/10.1 Open-API");
        resp.getWriter().write(GSON.toJson(body));
    }

    protected static JsonObject error(String message) {
        JsonObject o = new JsonObject();
        o.addProperty("error", message);
        return o;
    }

    /** Reads the request body (max 64 KB). Returns parsed JSON, or {"text": ...} when it is not JSON, or null when empty. */
    protected static JsonElement readBody(HttpServletRequest req) throws IOException {
        byte[] data = req.getInputStream().readNBytes(MAX_BODY + 1);
        if (data.length > MAX_BODY) throw new IOException("Body larger than 64 KB");
        String s = new String(data, StandardCharsets.UTF_8).trim();
        if (s.isEmpty()) return null;
        try {
            return JsonParser.parseString(s);
        } catch (RuntimeException notJson) {
            JsonObject o = new JsonObject();
            o.addProperty("text", s);
            return o;
        }
    }

    /** GET a URL and parse the reply as JSON. */
    protected static JsonElement fetchJson(String url) throws IOException, InterruptedException {
        HttpRequest r = HttpRequest.newBuilder(URI.create(url))
                .timeout(Duration.ofSeconds(12))
                .header("Accept", "application/json")
                .header("User-Agent", "KimbaCat/1.0 (+https://nexus-logistics.blogspot.com)")
                .GET().build();
        HttpResponse<String> res = HTTP.send(r, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        if (res.statusCode() / 100 != 2) throw new IOException("Upstream HTTP " + res.statusCode());
        return JsonParser.parseString(res.body());
    }

    /** Loads a JSON file bundled in WEB-INF/classes. */
    protected static JsonElement resource(String name) {
        try (InputStream in = Api.class.getClassLoader().getResourceAsStream(name)) {
            if (in == null) return new JsonObject();
            try (Reader rd = new InputStreamReader(in, StandardCharsets.UTF_8)) {
                return JsonParser.parseReader(rd);
            }
        } catch (IOException e) {
            return new JsonObject();
        }
    }

    protected static String str(JsonObject o, String key) {
        if (o == null || !o.has(key) || o.get(key).isJsonNull()) return null;
        JsonElement e = o.get(key);
        if (e.isJsonObject() && e.getAsJsonObject().has("$t")) return e.getAsJsonObject().get("$t").getAsString();
        return e.isJsonPrimitive() ? e.getAsString() : e.toString();
    }
}
