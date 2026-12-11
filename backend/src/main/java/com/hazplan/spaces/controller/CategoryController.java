package com.hazplan.spaces.controller;

import com.hazplan.spaces.model.Category;
import com.hazplan.spaces.service.CategoryService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.UncheckedIOException;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService servicio;

    public CategoryController(CategoryService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Category> listarCategorias() {
        return servicio.listarCategorias();
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> obtenerCategoria(@PathVariable("id") Long id) {
        try {
            return ResponseEntity.ok(servicio.obtenerCategoria(id));
        } catch (NoSuchElementException error) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", error.getMessage()));
        }
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> registrarCategoria(@RequestParam(value = "title", required = false) String titulo,
                                                 @RequestParam(value = "description", required = false) String descripcion,
                                                 @RequestParam(value = "file", required = false) MultipartFile archivo) {
        try {
            Category categoria = servicio.registrarCategoria(titulo, descripcion, archivo);
            return ResponseEntity.status(HttpStatus.CREATED).body(categoria);
        } catch (IllegalArgumentException error) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
        } catch (UncheckedIOException error) {
            return ResponseEntity.internalServerError().body(Map.of("mensaje", "No se pudo guardar la imagen de la categoría."));
        }
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<Resource> obtenerImagen(@PathVariable("id") Long id) {
        try {
            return servicio.obtenerImagen(id)
                    .map(imagen -> ResponseEntity.ok()
                            .contentType(imagen.getFilename().endsWith(".png") ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG)
                            .body(imagen))
                    .orElseGet(() -> ResponseEntity.notFound().build());
        } catch (NoSuchElementException error) {
            return ResponseEntity.notFound().build();
        }
    }
}
