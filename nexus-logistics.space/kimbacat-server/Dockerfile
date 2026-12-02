# Build:  docker build -t kimbacat .
# Run:    docker run -p 8080:8080 kimbacat   ->  http://localhost:8080/kimbacat/api/health
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /src
COPY pom.xml .
COPY src ./src
RUN mvn -q -B package

FROM tomcat:10.1-jre17
RUN rm -rf /usr/local/tomcat/webapps/*
COPY --from=build /src/target/kimbacat.war /usr/local/tomcat/webapps/kimbacat.war
COPY start.sh /usr/local/bin/start.sh
RUN chmod +x /usr/local/bin/start.sh
EXPOSE 8080
CMD ["/usr/local/bin/start.sh"]
