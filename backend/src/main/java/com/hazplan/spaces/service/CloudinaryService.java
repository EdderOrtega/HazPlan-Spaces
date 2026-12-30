package com.hazplan.spaces.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;

@Service
public class CloudinaryService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);
    private final String nube;
    private final RestClient cliente;

    public CloudinaryService(@Value("${CLOUDINARY_CLOUD_NAME:}") String nube,
                             @Value("${CLOUDINARY_API_KEY:}") String clave,
                             @Value("${CLOUDINARY_API_SECRET:}") String secreto,
                             @Value("${app.cloudinary.required:false}") boolean requerido) {
        this.nube = nube.strip();
        if (!this.nube.isEmpty() && !this.nube.matches("[a-zA-Z0-9_-]+")) {
            throw new IllegalStateException("Revisa CLOUDINARY_CLOUD_NAME.");
        }
        if (!requerido && !activo() && clave.isBlank() && secreto.isBlank()) {
            cliente = null;
            return;
        }
        if (!activo() || clave.isBlank() || secreto.isBlank()) {
            throw new IllegalStateException("Configura CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET.");
        }

        var http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        var fabrica = new JdkClientHttpRequestFactory(http);
        fabrica.setReadTimeout(Duration.ofSeconds(20));
        cliente = RestClient.builder()
                .baseUrl("https://api.cloudinary.com/v1_1/" + this.nube + "/image")
                .requestFactory(fabrica)
                .defaultHeaders(headers -> headers.setBasicAuth(clave, secreto))
                .build();
    }

    public boolean activo() {
        return !nube.isEmpty();
    }

    public Resource imagen(String nombre) {
        return UrlResource.from(URI.create("https://res.cloudinary.com/" + nube + "/image/upload/" + nombre));
    }

    public void subir(String nombre, byte[] contenido) {
        var datos = new LinkedMultiValueMap<String, Object>();
        datos.add("public_id", identificador(nombre));
        datos.add("overwrite", "false");
        datos.add("file", new ByteArrayResource(contenido) {
            @Override
            public String getFilename() {
                return nombre;
            }
        });

        try {
            Map<?, ?> respuesta = cliente.post().uri("/upload")
                    .contentType(MediaType.MULTIPART_FORM_DATA).body(datos)
                    .retrieve().body(Map.class);
            if (respuesta == null || !identificador(nombre).equals(respuesta.get("public_id"))
                    || Boolean.TRUE.equals(respuesta.get("existing"))) {
                throw new UncheckedIOException(new IOException("Cloudinary no confirmó la carga."));
            }
        } catch (RestClientException error) {
            throw new UncheckedIOException(new IOException("No se pudo subir la imagen a Cloudinary."));
        }
    }

    public void eliminar(String nombre) {
        var datos = new LinkedMultiValueMap<String, String>();
        datos.add("public_id", identificador(nombre));
        datos.add("invalidate", "true");
        try {
            cliente.post().uri("/destroy").contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(datos).retrieve().toBodilessEntity();
        } catch (RestClientException error) {
            log.warn("No se pudo retirar la imagen {} de Cloudinary.", nombre);
        }
    }

    private String identificador(String nombre) {
        return nombre.substring(0, nombre.lastIndexOf('.'));
    }
}

