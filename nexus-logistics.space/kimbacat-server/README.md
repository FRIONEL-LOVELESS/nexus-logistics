# KimbaCat Open-API server (Tomcat 10.1)

A real, deployable Tomcat web app that serves the same open JSON endpoints as the
in-page `window.KIMBACAT` API in the Nexus Logistics Blogger theme. No keys, no
login, CORS open (`Access-Control-Allow-Origin: *`).

The WAR is named `kimbacat.war`, so Tomcat mounts it at `/kimbacat` and every
endpoint lives under `/kimbacat/api/...`, the same paths the theme intercepts.

| Method | Path | What it returns |
|---|---|---|
| GET | `/kimbacat/api` | Index of all endpoints |
| GET | `/kimbacat/api/health` | Status, uptime, Tomcat + Java version |
| GET | `/kimbacat/api/apps` | Desktop app list (`?key=pet`), a snapshot in `apps.json` |
| GET | `/kimbacat/api/posts` | Posts proxied from `https://nexus-logistics.blogspot.com/feeds/posts/default?alt=json` (`?max=10&q=word&label=x`), cached 5 min |
| GET | `/kimbacat/api/weather` | Open-Meteo current weather (`?lat=36.16&lon=-86.78`, Nashville default), cached 10 min |
| GET/POST | `/kimbacat/api/navi` | NetNavi save slot (`?id=name`); POST a JSON object to save it (in memory, max 64 KB) |
| GET | `/kimbacat/api/chips` | Battle chip catalog + souls (`?code=S`, `?name=Sword`) |
| GET/POST | `/kimbacat/api/echo` | Echoes method, query and body |
| GET | `/kimbacat/api/openapi.json` | OpenAPI 3 description |

Opening `/kimbacat/` in a browser shows a small explorer page.

## Requirements

- JDK 17 or newer (Tomcat 10.1 itself needs Java 11+)
- Maven 3.8+
- Apache Tomcat **10.1.x** (Servlet 6.0, `jakarta.*` packages). Tomcat 9 will not work: it uses `javax.*`.

## Build

```sh
mvn package
# -> target/kimbacat.war
```

## Deploy on any Tomcat 10.1

1. Copy `target/kimbacat.war` into Tomcat's `webapps/` folder.
2. Start Tomcat (`bin/startup.sh` or `bin\startup.bat`). It unpacks the WAR automatically.
3. Check `http://localhost:8080/kimbacat/api/health`.

Redeploy by replacing the WAR; Tomcat picks it up on its own.

## Run with Docker

```sh
docker build -t kimbacat .
docker run -p 8080:8080 kimbacat
# http://localhost:8080/kimbacat/api/health
```

The image builds the WAR with Maven and runs it on the official `tomcat:10.1-jre17`
image. `start.sh` makes Tomcat listen on `$PORT` when a host provides one.

## Free places to host it

Free tiers change often, so check each provider's current terms before you rely on one.

- **Render**: create a Web Service from this folder's Git repo with the Docker runtime.
  The free instance sleeps after inactivity, so the first request after a pause is slow.
- **Koyeb**: deploy from the Git repo or Docker image; it has a small free instance.
- **Oracle Cloud Always Free**: a small always-free VM. Install Java 17 + Tomcat 10.1
  (or Docker) and drop the WAR into `webapps/`. Most work to set up, but it does not sleep.
- **Your own PC**: run Tomcat locally and share it through a free tunnel (for example
  Cloudflare Tunnel) for demos.

## Point the Blogger theme at the server

The theme answers `/kimbacat/api/...` inside the page by default. To use the real
server instead, run this in the page (or use the Remote box in the KimbaCat app):

```js
KIMBACAT.useRemote('https://your-host.example.com');   // blank string = back to in-page
KIMBACAT.get('/api/posts').then(console.log);
```

## Notes

- Everything is open by design. `/api/navi` slots are public: anyone who knows a slot id
  can read or overwrite it, and they reset when Tomcat restarts. Do not store anything private.
- Outbound calls go only to the Blogger feed and `api.open-meteo.com`, both keyless.
- `/api/apps` on the server is a snapshot (`src/main/resources/apps.json`); the in-page API
  reads the live list. Regenerate the snapshot if you add apps.
