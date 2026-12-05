package com.hazplan.spaces.controller;

import com.hazplan.spaces.model.SpaceImage;
import com.hazplan.spaces.service.SpaceImageService;
import com.hazplan.spaces.service.SpaceService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/spaces/{id}/images")
@CrossOrigin(origins = "http://localhost:5173")
public class SpaceImageController {

    private final SpaceImageService servicioImagenes;
    private final SpaceService servicioEspacios;

    public SpaceImageController(SpaceImageService servicioImagenes, SpaceService servicioEspacios) {
        this.servicioImagenes = servicioImagenes;
        this.servicioEspacios = servicioEspacios;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> subirImagen(@PathVariable("id") Long id,
                                         @RequestParam(value = "file", required = false) MultipartFile archivo) {
        try {
            SpaceImage imagen = servicioImagenes.uploadImage(id, archivo);
            return ResponseEntity.status(HttpStatus.CREATED).body(imagen);
        } catch (NoSuchElementException error) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", "Espacio no encontrado"));
        } catch (IllegalArgumentException error) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
        } catch (RuntimeException error) {
            return ResponseEntity.internalServerError().body(Map.of("mensaje", "No se pudo guardar la imagen"));
        }
    }

    @GetMapping
    public ResponseEntity<?> listarImagenes(@PathVariable("id") Long id) {
        try {
            servicioEspacios.getSpaceById(id);
            return ResponseEntity.ok(servicioImagenes.getImagesBySpaceId(id));
        } catch (NoSuchElementException error) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", "Espacio no encontrado"));
        }
    }

    @GetMapping("/{filename}")
    public ResponseEntity<Resource> obtenerImagen(@PathVariable("id") Long id,
                                                  @PathVariable("filename") String nombre) {
        MediaType tipo = nombre.endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;
        return servicioImagenes.getImageFile(id, nombre)
                .map(imagen -> ResponseEntity.ok().contentType(tipo).body(imagen))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
