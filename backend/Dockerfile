FROM eclipse-temurin:22-jdk-jammy AS build
WORKDIR /build
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
COPY src/main/ src/main/
RUN sh ./mvnw -B -DskipTests package

FROM eclipse-temurin:22-jre-jammy
WORKDIR /app
COPY --from=build /build/target/spaces-*.jar /app/hazplan.jar
USER 10001:10001
ENV SPRING_PROFILES_ACTIVE=railway
ENTRYPOINT ["java", "-jar", "/app/hazplan.jar"]
