package com.hazplan.spaces.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.hazplan.spaces.repository.ReviewRepository.Resumen;
import com.hazplan.spaces.service.ReviewService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

@RestController
@RequestMapping("/api/spaces")
public class ReviewController {
    private static final Set<String> CAMPOS = Set.of("reservationId", "rating", "comment");
    private final ReviewService servicio;

    public ReviewController(ReviewService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/{spaceId}/reviews")
    public Map<String, Object> listar(@PathVariable Long spaceId) {
        return servicio.listar(spaceId);
    }

    @GetMapping("/reviews/summary")
    public List<Resumen> resumenCatalogo() {
        return servicio.resumenCatalogo();
    }

    @GetMapping("/{spaceId}/reviews/eligibility")
    public Map<String, Object> elegibilidad(@PathVariable Long spaceId) {
        return servicio.elegibilidad(spaceId);
    }

    @PostMapping("/{spaceId}/reviews")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> publicar(@PathVariable Long spaceId, @RequestBody JsonNode datos) {
        if (!datos.isObject() || datos.properties().stream().anyMatch(campo -> !CAMPOS.contains(campo.getKey()))) {
            throw new IllegalArgumentException("Solo se admiten reservationId, rating y comment.");
        }
        JsonNode reserva = datos.path("reservationId");
        JsonNode puntuacion = datos.path("rating");
        JsonNode comentario = datos.get("comment");
        if (!reserva.isIntegralNumber() || !reserva.canConvertToLong()) {
            throw new IllegalArgumentException("El ID de reserva debe ser un entero positivo.");
        }
        if (!puntuacion.isIntegralNumber() || !puntuacion.canConvertToInt()) {
            throw new IllegalArgumentException("La puntuación debe ser un entero de 1 a 5.");
        }
        if (comentario != null && !comentario.isNull() && !comentario.isTextual()) {
            throw new IllegalArgumentException("El comentario debe ser texto.");
        }
        return servicio.publicar(spaceId, reserva.longValue(), puntuacion.intValue(),
                comentario == null ? null : comentario.textValue());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> invalida(IllegalArgumentException error) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<?> formatoInvalido() {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "El formato de la solicitud no es válido."));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<?> noEncontrada(NoSuchElementException error) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<?> noFinalizada(AccessDeniedException error) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> conflicto(DataIntegrityViolationException error) {
        String mensaje = error instanceof DuplicateKeyException
                ? "Esta reserva ya tiene una valoración."
                : "No se pudo valorar la reserva. Comprueba si ya tiene una valoración.";
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", mensaje));
    }
}
