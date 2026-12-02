#!/bin/sh
# Free hosts often pass the port in $PORT. Point Tomcat's HTTP connector at it (default 8080).
PORT="${PORT:-8080}"
sed -i "s/port=\"8080\"/port=\"$PORT\"/" /usr/local/tomcat/conf/server.xml
exec catalina.sh run
