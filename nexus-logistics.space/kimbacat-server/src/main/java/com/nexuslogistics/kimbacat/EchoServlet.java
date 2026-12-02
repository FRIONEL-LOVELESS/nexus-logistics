package com.nexuslogistics.kimbacat;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;

@WebServlet(urlPatterns = "/api/echo")
public class EchoServlet extends Api {
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        echo(req, resp, false);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        echo(req, resp, true);
    }

    private void echo(HttpServletRequest req, HttpServletResponse resp, boolean withBody) throws IOException {
        JsonObject o = new JsonObject();
        o.addProperty("method", req.getMethod());
        o.addProperty("path", req.getRequestURI());
        JsonObject q = new JsonObject();
        for (Map.Entry<String, String[]> e : req.getParameterMap().entrySet()) q.addProperty(e.getKey(), String.join(",", e.getValue()));
        o.add("query", q);
        try {
            o.add("body", withBody ? readBody(req) : null);
        } catch (IOException tooBig) {
            send(resp, 413, error(tooBig.getMessage()));
            return;
        }
        o.addProperty("time", Instant.now().toString());
        send(resp, 200, o);
    }
}
