# One program: builds the website (React) and the server (Java) and puts the website inside the server.
# Used for the free test host (Render). Local development does not use this file.

# 1) website
FROM node:20-alpine AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) server (with the website copied inside as static files)
FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /app
COPY backend/pom.xml .
RUN mvn -q -B dependency:go-offline
COPY backend/src ./src
COPY --from=web /web/dist ./src/main/resources/static
RUN mvn -q -B -DskipTests package

# 3) run
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=api /app/target/pasticeri-troka-backend-0.1.0.jar app.jar
# Free hosts have little memory (512 MB): keep Java small
ENV JAVA_TOOL_OPTIONS="-Xmx300m -XX:+UseSerialGC"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar", "--spring.profiles.active=demo"]
