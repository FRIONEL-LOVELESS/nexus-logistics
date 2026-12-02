package com.nexuslogistics.kimbacat;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** /api (index), /api/openapi.json, and a JSON 404 for any other /api/... path. */
@WebServlet(urlPatterns = "/api/*")
public class IndexServlet extends Api {
    static final String[][] ROUTES = {
            {"/api", "GET", "Index of every endpoint"},
            {"/api/health", "GET", "Liveness + uptime"},
            {"/api/apps", "GET", "Desktop apps (?key=pet)"},
            {"/api/posts", "GET", "Blog posts from nexus-logistics.blogspot.com (?max=10&q=word&label=x)"},
            {"/api/weather", "GET", "Current weather from Open-Meteo (?lat=36.16&lon=-86.78)"},
            {"/api/navi", "GET,POST", "NetNavi save data (?id=name). POST a JSON body to save it"},
            {"/api/chips", "GET", "Battle chip catalog (?code=S, ?name=Sword)"},
            {"/api/echo", "GET,POST", "Echoes your request"},
            {"/api/openapi.json", "GET", "OpenAPI 3 description of this API"}
    };

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String p = req.getPathInfo();
        String base = req.getContextPath();
        if (p == null || "/".equals(p)) {
            JsonObject o = new JsonObject();
            o.addProperty("name", "KimbaCat Open-API");
            o.addProperty("base", base + "/api/");
            o.addProperty("auth", "none (open)");
            JsonArray list = new JsonArray();
            for (String[] r : ROUTES) {
                JsonObject e = new JsonObject();
                e.addProperty("path", base + r[0]);
                e.addProperty("method", r[1]);
                e.addProperty("desc", r[2]);
                list.add(e);
            }
            o.add("endpoints", list);
            send(resp, 200, o);
        } else if ("/openapi.json".equals(p)) {
            JsonObject spec = new JsonObject();
            spec.addProperty("openapi", "3.0.3");
            JsonObject info = new JsonObject();
            info.addProperty("title", "KimbaCat Open-API");
            info.addProperty("version", "1.0.0");
            info.addProperty("description", "Open JSON API for the Nexus desktop. No keys, no login.");
            spec.add("info", info);
            JsonArray servers = new JsonArray();
            JsonObject srv = new JsonObject();
            srv.addProperty("url", base + "/api");
            servers.add(srv);
            spec.add("servers", servers);
            JsonObject paths = new JsonObject();
            for (String[] r : ROUTES) {
                JsonObject ops = new JsonObject();
                for (String m : r[1].split(",")) {
                    JsonObject op = new JsonObject();
                    op.addProperty("summary", r[2]);
                    JsonObject ok = new JsonObject();
                    ok.addProperty("description", "JSON");
                    JsonObject responses = new JsonObject();
                    responses.add("200", ok);
                    op.add("responses", responses);
                    ops.add(m.toLowerCase(), op);
                }
                String key = r[0].substring(4);
                paths.add(key.isEmpty() ? "/" : key, ops);
            }
            spec.add("paths", paths);
            send(resp, 200, spec);
        } else {
            JsonObject e = error("No route /api" + p);
            e.addProperty("see", base + "/api");
            send(resp, 404, e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        send(resp, 405, error("POST is not allowed here. See " + req.getContextPath() + "/api"));
    }
}
