package com.hazplan.spaces.controller;

import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

import java.io.IOException;
import java.util.Optional;

class RespuestaImagen {

    static ResponseEntity<Resource> servir(Optional<Resource> resultado) throws IOException {
        if (resultado.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        Resource imagen = resultado.get();
        if (imagen instanceof UrlResource remota) {
            return ResponseEntity.status(HttpStatus.FOUND).location(remota.getURI()).build();
        }
        MediaType tipo = imagen.getFilename().endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok().contentType(tipo).body(imagen);
    }
}

