package com.nexuslogistics.kimbacat;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;

/** Snapshot of the desktop's apps (apps.json). The in-page API reads the live list instead. */
@WebServlet(urlPatterns = "/api/apps")
public class AppsServlet extends Api {
    private JsonArray apps;

    @Override
    public void init() {
        JsonElement e = resource("apps.json");
        apps = e.isJsonArray() ? e.getAsJsonArray() : new JsonArray();
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String key = req.getParameter("key");
        if (key != null) {
            for (JsonElement a : apps) {
                if (key.equals(str(a.getAsJsonObject(), "key"))) { send(resp, 200, a); return; }
            }
            send(resp, 404, error("No app with key " + key));
            return;
        }
        JsonObject o = new JsonObject();
        o.addProperty("count", apps.size());
        o.addProperty("note", "Server snapshot. The live list comes from the page itself.");
        o.add("apps", apps);
        send(resp, 200, o);
    }
}
