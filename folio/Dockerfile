# =============================================================================
# Folio Backend — Multi-stage Docker Build
# =============================================================================
# Stage 1: Build the fat JAR with Gradle (deps cached in a separate layer)
# Stage 2: Run the JAR on a minimal JRE Alpine image
#
# Build:  docker build -t folio-backend .
# Run:    docker run -p 8080:8080 --env-file ../.env folio-backend
# =============================================================================

# ---------------------------------------------------------------------------
# Stage 1: build
# ---------------------------------------------------------------------------
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

# Copy Gradle wrapper and build config first so dependency resolution is cached.
# This layer is invalidated only when build files change — not on every src edit.
COPY gradlew gradlew.bat settings.gradle build.gradle ./
COPY gradle ./gradle
RUN chmod +x gradlew && ./gradlew dependencies --no-daemon -q

# Now copy source and build the fat JAR (skip tests — CI runs them separately).
COPY src ./src
RUN ./gradlew bootJar --no-daemon -x test

# ---------------------------------------------------------------------------
# Stage 2: runtime
# ---------------------------------------------------------------------------
FROM eclipse-temurin:21-jre-alpine

# Non-root user for least-privilege container execution.
RUN addgroup -g 1001 folio && adduser -u 1001 -G folio -s /bin/sh -D folio

WORKDIR /app
COPY --from=build /app/build/libs/*.jar app.jar

USER folio
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:8080/actuator/health | grep UP || exit 1

ENTRYPOINT ["java", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-XX:+UseG1GC", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "-Dspring.profiles.active=${SPRING_PROFILES_ACTIVE:-prod}", \
  "-jar", "app.jar"]
