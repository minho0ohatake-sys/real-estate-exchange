# ===== Build stage =====
FROM eclipse-temurin:21-jdk AS build

WORKDIR /app

# Copy Maven wrapper và pom trước để tận dụng cache layer
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline

COPY src ./src
RUN ./mvnw -B clean package -DskipTests

# ===== Runtime stage =====
FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

# Ảnh demo có sẵn trong repo (Render là filesystem tạm, upload mới sẽ mất khi redeploy)
COPY uploads ./uploads

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
