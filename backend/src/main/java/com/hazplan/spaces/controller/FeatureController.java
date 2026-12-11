package com.hazplan.spaces.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.hazplan.spaces.model.Feature;
import com.hazplan.spaces.service.FeatureService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/features")
public class FeatureController {

    private final FeatureService servicio;

    public FeatureController(FeatureService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Feature> listarCaracteristicas() {
        return servicio.listarCaracteristicas();
    }

    @GetMapping("/{id}")
    public Feature obtenerCaracteristica(@PathVariable("id") Long id) {
        return servicio.obtenerCaracteristica(id);
    }

    @PostMapping
    public ResponseEntity<Feature> registrarCaracteristica(@RequestBody JsonNode datos) {
        validarObjeto(datos);
        Feature caracteristica = servicio.registrarCaracteristica(
                datos.path("name").textValue(), datos.path("icon").textValue());
        return ResponseEntity.status(HttpStatus.CREATED).body(caracteristica);
    }

    @PutMapping("/{id}")
    public Feature actualizarCaracteristica(@PathVariable("id") Long id, @RequestBody JsonNode datos) {
        validarObjeto(datos);
        return servicio.actualizarCaracteristica(id, datos.path("name").textValue(), datos.path("icon").textValue());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminarCaracteristica(@PathVariable("id") Long id) {
        servicio.eliminarCaracteristica(id);
        return ResponseEntity.noContent().build();
    }

    private void validarObjeto(JsonNode datos) {
        if (!datos.isObject()) {
            throw new IllegalArgumentException("Envía un objeto JSON con el nombre y el identificador del ícono.");
        }
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> datosInvalidos(IllegalArgumentException error) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> caracteristicaInexistente(NoSuchElementException error) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> jsonInvalido() {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "Envía un objeto JSON válido para la característica."));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> idInvalido() {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "El ID de la característica debe ser un entero positivo."));
    }
}
