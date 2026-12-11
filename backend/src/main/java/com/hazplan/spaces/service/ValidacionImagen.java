package com.hazplan.spaces.service;

import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Iterator;

final class ValidacionImagen {

    private static final int MAXIMO_BYTES = 5 * 1024 * 1024;
    private static final int TAMANO_MUESTRA = 2048;

    private ValidacionImagen() {
    }

    static byte[] leerContenido(MultipartFile archivo) {
        if (archivo == null || archivo.isEmpty()) {
            throw new IllegalArgumentException("La imagen es obligatoria y no puede estar vacía");
        }
        if (archivo.getSize() > MAXIMO_BYTES) {
            throw new IllegalArgumentException("La imagen no puede superar los 5 MB");
        }

        try (InputStream entrada = archivo.getInputStream()) {
            byte[] contenido = entrada.readNBytes(MAXIMO_BYTES + 1);
            if (contenido.length == 0) {
                throw new IllegalArgumentException("La imagen no puede estar vacía");
            }
            if (contenido.length > MAXIMO_BYTES) {
                throw new IllegalArgumentException("La imagen no puede superar los 5 MB");
            }
            return contenido;
        } catch (IOException error) {
            throw new UncheckedIOException("No se pudo leer el archivo de imagen", error);
        }
    }

    static String validarImagen(byte[] contenido, String tipoDeclarado) {
        try (var entrada = new MemoryCacheImageInputStream(new ByteArrayInputStream(contenido))) {
            Iterator<ImageReader> lectores = ImageIO.getImageReaders(entrada);
            if (!lectores.hasNext()) {
                throw new IllegalArgumentException("El archivo debe ser una imagen JPEG o PNG");
            }

            ImageReader lector = lectores.next();
            try {
                String formato = lector.getFormatName();
                String extension;
                if ("JPEG".equalsIgnoreCase(formato) && "image/jpeg".equalsIgnoreCase(tipoDeclarado)) {
                    extension = "jpg";
                } else if ("PNG".equalsIgnoreCase(formato) && "image/png".equalsIgnoreCase(tipoDeclarado)) {
                    extension = "png";
                } else {
                    throw new IllegalArgumentException("El archivo debe ser una imagen JPEG o PNG y coincidir con su tipo declarado");
                }

                lector.setInput(entrada, true, true);
                ImageReadParam parametros = lector.getDefaultReadParam();
                // Comprueba el contenido sin reservar la imagen completa en memoria.
                parametros.setSourceSubsampling(
                        Math.ceilDiv(lector.getWidth(0), TAMANO_MUESTRA),
                        Math.ceilDiv(lector.getHeight(0), TAMANO_MUESTRA),
                        0, 0);
                lector.read(0, parametros);
                return extension;
            } finally {
                lector.dispose();
            }
        } catch (IOException error) {
            throw new IllegalArgumentException("El contenido de la imagen no es válido", error);
        }
    }
}
