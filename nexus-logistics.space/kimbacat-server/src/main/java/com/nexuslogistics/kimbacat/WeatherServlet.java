package com.nexuslogistics.kimbacat;

import com.google.gson.JsonObject;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Current weather from Open-Meteo (free, keyless). Same field names as the in-page /api/weather. Cached 10 minutes per spot. */
@WebServlet(urlPatterns = "/api/weather")
public class WeatherServlet extends Api {
    private static final long TTL_MS = 10 * 60 * 1000;
    private static final String[] DIRS = {"N", "NE", "E", "SE", "S", "SW", "W", "NW"};
    private final Map<String, Object[]> cache = new ConcurrentHashMap<>();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        double lat = num(req.getParameter("lat"), 36.16, -90, 90);
        double lon = num(req.getParameter("lon"), -86.78, -180, 180);
        String key = String.format(Locale.ROOT, "%.2f,%.2f", lat, lon);
        Object[] hit = cache.get(key);
        if (hit != null && System.currentTimeMillis() - (Long) hit[0] < TTL_MS) { send(resp, 200, hit[1]); return; }
        try {
            String url = String.format(Locale.ROOT,
                    "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f&current=temperature_2m,relative_humidity_2m,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,is_day",
                    lat, lon);
            JsonObject c = fetchJson(url).getAsJsonObject().getAsJsonObject("current");
            double t = c.get("temperature_2m").getAsDouble();
            int code = c.get("weather_code").getAsInt();
            String[] w = wmo(code);
            JsonObject o = new JsonObject();
            o.addProperty("lat", lat);
            o.addProperty("lon", lon);
            o.addProperty("tempC", Math.round(t * 10) / 10.0);
            o.addProperty("tempF", Math.round((t * 9 / 5 + 32) * 10) / 10.0);
            o.add("humidity", c.get("relative_humidity_2m"));
            o.add("pressureHpa", c.get("surface_pressure"));
            o.add("windKmh", c.get("wind_speed_10m"));
            o.addProperty("windDir", DIRS[(int) Math.round(c.get("wind_direction_10m").getAsDouble() / 45.0) % 8]);
            o.addProperty("condition", w[0]);
            o.addProperty("icon", c.has("is_day") && c.get("is_day").getAsInt() == 0 && code <= 1 ? "🌙" : w[1]);
            o.addProperty("source", "server (lat/lon query, Nashville default)");
            o.addProperty("updated", Instant.now().toString());
            o.addProperty("provider", "Open-Meteo");
            cache.put(key, new Object[]{System.currentTimeMillis(), o});
            send(resp, 200, o);
        } catch (Exception e) {
            JsonObject err = error("Weather service unreachable");
            err.addProperty("detail", String.valueOf(e.getMessage()));
            send(resp, 503, err);
        }
    }

    private static double num(String v, double def, double min, double max) {
        try {
            double d = Double.parseDouble(v);
            return (Double.isFinite(d) && d >= min && d <= max) ? d : def;
        } catch (Exception e) {
            return def;
        }
    }

    static String[] wmo(int c) {
        if (c == 0) return new String[]{"Clear sky", "☀️"};
        if (c <= 2) return new String[]{"Partly cloudy", "⛅"};
        if (c == 3) return new String[]{"Overcast", "☁️"};
        if (c == 45 || c == 48) return new String[]{"Fog", "🌫️"};
        if (c >= 51 && c <= 57) return new String[]{"Drizzle", "🌦️"};
        if (c >= 61 && c <= 67) return new String[]{c >= 65 ? "Heavy rain" : "Rain", "🌧️"};
        if (c >= 71 && c <= 77) return new String[]{"Snow", "🌨️"};
        if (c >= 80 && c <= 82) return new String[]{"Rain showers", "🌦️"};
        if (c == 85 || c == 86) return new String[]{"Snow showers", "🌨️"};
        if (c >= 95) return new String[]{"Thunderstorm", "⛈️"};
        return new String[]{"Unknown", "❔"};
    }
}
