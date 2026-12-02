package com.nexuslogistics.kimbacat;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Proxies the public Blogger feed and returns a small, clean JSON list of posts. Cached 5 minutes. */
@WebServlet(urlPatterns = "/api/posts")
public class PostsServlet extends Api {
    static final String FEED = "https://nexus-logistics.blogspot.com/feeds/posts/default?alt=json";
    private static final long TTL_MS = 5 * 60 * 1000;
    private final Map<Integer, Object[]> cache = new ConcurrentHashMap<>();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        int max = clamp(req.getParameter("max"), 10);
        String q = req.getParameter("q");
        String label = req.getParameter("label");
        JsonObject data;
        try {
            data = load(max);
        } catch (Exception e) {
            JsonObject err = error("Blog feed unreachable");
            err.addProperty("detail", String.valueOf(e.getMessage()));
            err.add("posts", new JsonArray());
            send(resp, 503, err);
            return;
        }
        JsonArray out = new JsonArray();
        for (JsonElement el : data.getAsJsonArray("posts")) {
            JsonObject p = el.getAsJsonObject();
            String hay = (str(p, "title") + " " + str(p, "summary")).toLowerCase(Locale.ROOT);
            if (q != null && !q.isBlank() && !hay.contains(q.toLowerCase(Locale.ROOT))) continue;
            if (label != null && !label.isBlank()) {
                boolean has = false;
                for (JsonElement l : p.getAsJsonArray("labels")) if (label.equals(l.getAsString())) has = true;
                if (!has) continue;
            }
            out.add(p);
        }
        JsonObject o = new JsonObject();
        o.add("blog", data.get("blog"));
        o.addProperty("source", "nexus-logistics.blogspot.com feed (server proxy)");
        o.add("total", data.get("total"));
        o.addProperty("count", out.size());
        o.add("posts", out);
        send(resp, 200, o);
    }

    private JsonObject load(int max) throws Exception {
        Object[] hit = cache.get(max);
        if (hit != null && System.currentTimeMillis() - (Long) hit[0] < TTL_MS) return (JsonObject) hit[1];
        JsonObject feed = fetchJson(FEED + "&max-results=" + max).getAsJsonObject().getAsJsonObject("feed");
        JsonArray posts = new JsonArray();
        if (feed != null && feed.has("entry")) {
            for (JsonElement el : feed.getAsJsonArray("entry")) {
                JsonObject e = el.getAsJsonObject();
                JsonObject p = new JsonObject();
                String id = str(e, "id");
                p.addProperty("id", id == null ? "" : id.substring(id.lastIndexOf("post-") + (id.contains("post-") ? 5 : 0)));
                p.addProperty("title", str(e, "title"));
                p.addProperty("published", str(e, "published"));
                p.addProperty("updated", str(e, "updated"));
                String url = null;
                if (e.has("link")) for (JsonElement l : e.getAsJsonArray("link")) {
                    JsonObject lo = l.getAsJsonObject();
                    if ("alternate".equals(str(lo, "rel"))) url = str(lo, "href");
                }
                p.addProperty("url", url);
                JsonArray labels = new JsonArray();
                if (e.has("category")) for (JsonElement c : e.getAsJsonArray("category")) labels.add(str(c.getAsJsonObject(), "term"));
                p.add("labels", labels);
                String html = e.has("content") ? str(e, "content") : str(e, "summary");
                String text = html == null ? "" : html.replaceAll("<[^>]*>", " ").replace("&nbsp;", " ").replaceAll("\\s+", " ").trim();
                p.addProperty("summary", text.length() > 240 ? text.substring(0, 240) : text);
                posts.add(p);
            }
        }
        JsonObject data = new JsonObject();
        data.addProperty("blog", feed == null ? "Nexus Logistics" : str(feed, "title"));
        String total = feed == null ? null : str(feed, "openSearch$totalResults");
        data.addProperty("total", total == null ? posts.size() : Integer.parseInt(total));
        data.add("posts", posts);
        cache.put(max, new Object[]{System.currentTimeMillis(), data});
        return data;
    }

    private static int clamp(String v, int def) {
        try { return Math.max(1, Math.min(50, Integer.parseInt(v))); } catch (Exception e) { return def; }
    }
}
