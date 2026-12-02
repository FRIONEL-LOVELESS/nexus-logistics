package com.nexuslogistics.kimbacat;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.time.Instant;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * NetNavi save slots, kept in memory (they reset when Tomcat restarts).
 * GET /api/navi?id=name reads a slot; POST /api/navi?id=name with a JSON body saves it.
 * Open by design: anyone who knows a slot id can read or overwrite it, so never store anything private.
 */
@WebServlet(urlPatterns = "/api/navi")
public class NaviServlet extends Api {
    private static final int MAX_SLOTS = 1000;
    private final Map<String, JsonObject> slots = Collections.synchronizedMap(new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, JsonObject> eldest) {
            return size() > MAX_SLOTS;
        }
    });

    private static String id(HttpServletRequest req) {
        String id = req.getParameter("id");
        if (id == null || id.isBlank()) return "default";
        id = id.replaceAll("[^A-Za-z0-9_.-]", "");
        return id.isEmpty() ? "default" : (id.length() > 40 ? id.substring(0, 40) : id);
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String id = id(req);
        JsonObject slot = slots.get(id);
        if (slot == null) {
            JsonObject o = new JsonObject();
            o.addProperty("id", id);
            o.add("navi", null);
            o.addProperty("note", "Empty slot. POST JSON here to save NetNavi data.");
            send(resp, 200, o);
            return;
        }
        send(resp, 200, slot);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        JsonElement body;
        try {
            body = readBody(req);
        } catch (IOException tooBig) {
            send(resp, 413, error(tooBig.getMessage()));
            return;
        }
        if (body == null || !body.isJsonObject()) {
            send(resp, 400, error("Send a JSON object, e.g. {\"navi\":\"kimbacat\",\"hand\":7}"));
            return;
        }
        String id = id(req);
        JsonObject slot = new JsonObject();
        slot.addProperty("id", id);
        slot.add("navi", body);
        slot.addProperty("savedAt", Instant.now().toString());
        slots.put(id, slot);
        JsonObject o = new JsonObject();
        o.addProperty("saved", true);
        o.add("data", slot);
        send(resp, 200, o);
    }
}
