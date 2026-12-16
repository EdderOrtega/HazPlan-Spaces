package com.hazplan.spaces.controller;

import com.hazplan.spaces.model.Space;
import com.hazplan.spaces.service.FavoriteService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/favorites")
public class FavoriteController {

    private final FavoriteService servicio;

    public FavoriteController(FavoriteService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Space> listarFavoritos() {
        return servicio.listarFavoritos();
    }

    @GetMapping("/ids")
    public List<Long> listarIdsDeEspacios() {
        return servicio.listarIdsDeEspacios();
    }

    @PutMapping("/{spaceId}")
    public ResponseEntity<Void> agregarFavorito(@PathVariable("spaceId") Long espacioId) {
        servicio.agregarFavorito(espacioId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{spaceId}")
    public ResponseEntity<Void> retirarFavorito(@PathVariable("spaceId") Long espacioId) {
        servicio.retirarFavorito(espacioId);
        return ResponseEntity.noContent().build();
    }

    @ExceptionHandler({MethodArgumentTypeMismatchException.class, IllegalArgumentException.class})
    public ResponseEntity<Map<String, String>> idInvalido() {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "El ID del espacio debe ser un entero positivo."));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> espacioInexistente(NoSuchElementException error) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", error.getMessage()));
    }
}
