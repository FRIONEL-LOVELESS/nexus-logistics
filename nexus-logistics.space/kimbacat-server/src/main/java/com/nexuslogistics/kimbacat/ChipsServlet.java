package com.nexuslogistics.kimbacat;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.util.Locale;

/** Battle chip catalog (chips.json, same data as the in-page NetNavi module). */
@WebServlet(urlPatterns = "/api/chips")
public class ChipsServlet extends Api {
    private JsonObject data;

    @Override
    public void init() {
        JsonElement e = resource("chips.json");
        data = e.isJsonObject() ? e.getAsJsonObject() : new JsonObject();
        if (!data.has("chips")) data.add("chips", new JsonArray());
        if (!data.has("souls")) data.add("souls", new JsonArray());
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String code = req.getParameter("code");
        String name = req.getParameter("name");
        JsonArray out = new JsonArray();
        for (JsonElement el : data.getAsJsonArray("chips")) {
            JsonObject c = el.getAsJsonObject();
            if (name != null && !name.equalsIgnoreCase(str(c, "name"))) continue;
            if (code != null && !code.isBlank()) {
                boolean ok = false;
                for (JsonElement k : c.getAsJsonArray("codes")) {
                    String s = k.getAsString();
                    if (s.equals("*") || s.equals(code.toUpperCase(Locale.ROOT))) ok = true;
                }
                if (!ok) continue;
            }
            out.add(c);
        }
        JsonObject o = new JsonObject();
        o.addProperty("count", out.size());
        o.add("chips", out);
        o.add("souls", data.get("souls"));
        send(resp, 200, o);
    }
}
