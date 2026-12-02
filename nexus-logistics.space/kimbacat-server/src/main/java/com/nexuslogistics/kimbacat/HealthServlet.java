package com.nexuslogistics.kimbacat;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.time.Instant;

@WebServlet(urlPatterns = "/api/health")
public class HealthServlet extends Api {
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        JsonObject o = new JsonObject();
        o.addProperty("status", "UP");
        o.addProperty("server", "KimbaCat Open-API on " + getServletContext().getServerInfo());
        o.addProperty("servletApi", getServletContext().getMajorVersion() + "." + getServletContext().getMinorVersion());
        o.addProperty("java", System.getProperty("java.version"));
        o.addProperty("mode", "server");
        o.addProperty("uptimeSec", (System.currentTimeMillis() - BOOT) / 1000);
        o.addProperty("time", Instant.now().toString());
        o.addProperty("routes", IndexServlet.ROUTES.length);
        send(resp, 200, o);
    }
}
