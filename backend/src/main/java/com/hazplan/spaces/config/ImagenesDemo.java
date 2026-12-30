package com.hazplan.spaces.config;

import com.hazplan.spaces.service.CloudinaryService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;

@Component
public class ImagenesDemo implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(ImagenesDemo.class);
    private static final Path ORIGEN = Path.of("..", "database", "images").toAbsolutePath().normalize();
    private static final Path DESTINO = Path.of("uploads").toAbsolutePath().normalize();
    private final JdbcTemplate jdbc;
    private final CloudinaryService cloudinary;

    public ImagenesDemo(JdbcTemplate jdbc, CloudinaryService cloudinary) {
        this.cloudinary = cloudinary;
        this.jdbc = jdbc;
    }

    @Override
    public void run(String... argumentos) {
        if (cloudinary.activo()) {
            return;
        }
        String base = jdbc.queryForObject("SELECT DATABASE()", String.class);
        if (!"hazplan_spaces_demo".equals(base)) {
            return;
        }

        if (!Files.isDirectory(ORIGEN)) {
            log.warn("No se encontró database/images. Inicia el backend desde la carpeta backend.");
            return;
        }

        var rutas = jdbc.queryForList(
                "SELECT image_path FROM categories UNION SELECT image_path FROM space_images", String.class);
        for (String ruta : rutas) {
            if (ruta == null || !ruta.matches("uploads/(categories/)?[a-f0-9-]{36}\\.jpg")) {
                continue;
            }
            try {
                copiarSiFalta(Path.of(ruta.substring("uploads/".length())));
            } catch (IOException error) {
                log.warn("No se pudo copiar la imagen de demostración {}", ruta);
            }
        }
    }

    private void copiarSiFalta(Path relativa) throws IOException {
        Path origen = ORIGEN.resolve(relativa);
        Path destino = DESTINO.resolve(relativa);
        if (!Files.isRegularFile(origen, LinkOption.NOFOLLOW_LINKS)
                || Files.exists(destino, LinkOption.NOFOLLOW_LINKS)) {
            return;
        }

        Files.createDirectories(DESTINO);
        if (!DESTINO.toRealPath().equals(DESTINO) || !origen.toRealPath().equals(origen)) {
            return;
        }
        Files.createDirectories(destino.getParent());
        if (destino.getParent().toRealPath().equals(destino.getParent())) {
            Files.copy(origen, destino);
        }
    }
}
