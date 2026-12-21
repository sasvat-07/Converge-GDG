# ---- build -------------------------------------------------------------------------------
FROM maven:3.10.2-eclipse-temurin-27 AS build
WORKDIR /workspace
COPY pom.xml .
# Dependencies in their own layer, so source changes don't re-download them.
RUN mvn -B -ntp -q dependency:go-offline
COPY src ./src
RUN mvn -B -ntp -q -o -DskipTests package \
    && cp target/converge-api-*.jar /workspace/app.jar

# ---- runtime -----------------------------------------------------------------------------
FROM eclipse-temurin:17-jre-jammy

LABEL org.opencontainers.image.title="converge-api" \
      org.opencontainers.image.description="Converge core API (Spring Boot)" \
      org.opencontainers.image.source="https://github.com/sasvat007/Converge-GDG" \
      org.opencontainers.image.licenses="MIT"

# Pick up OS security fixes published after the base image was built.
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --create-home appuser
WORKDIR /app
COPY --from=build /workspace/app.jar app.jar
USER appuser

ENV SPRING_PROFILES_ACTIVE=prod \
    JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError"
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD curl -fsS http://localhost:8080/actuator/health/liveness || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
