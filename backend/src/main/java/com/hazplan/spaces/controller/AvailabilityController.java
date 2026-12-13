package com.hazplan.spaces.controller;

import com.hazplan.spaces.service.AvailabilityService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/spaces")
public class AvailabilityController {

    private final AvailabilityService servicio;

    public AvailabilityController(AvailabilityService servicio) {
        this.servicio = servicio;
    }

    @GetMapping("/{id}/availability")
    public Map<String, Object> consultarCalendario(@PathVariable("id") Long id,
            @RequestParam(value = "startDate", required = false) String fechaInicial,
            @RequestParam(value = "endDate", required = false) String fechaFinal) {
        LocalDate inicio = leerFecha(fechaInicial, "startDate");
        LocalDate fin = leerFecha(fechaFinal, "endDate");
        var ocupados = servicio.consultarRangosOcupados(id, inicio, fin);
        return Map.of("spaceId", id, "startDate", inicio, "endDate", fin,
                "today", servicio.hoyEnMonterrey(), "occupiedRanges", ocupados);
    }

    @GetMapping("/availability")
    public Map<String, Object> consultarEspaciosDisponibles(
            @RequestParam(value = "startDate", required = false) String fechaInicial,
            @RequestParam(value = "endDate", required = false) String fechaFinal) {
        LocalDate inicio = leerFecha(fechaInicial, "startDate");
        LocalDate fin = leerFecha(fechaFinal, "endDate");
        var disponibles = servicio.consultarIdsDisponibles(inicio, fin);
        return Map.of("startDate", inicio, "endDate", fin, "availableSpaceIds", disponibles);
    }

    private LocalDate leerFecha(String valor, String parametro) {
        if (valor == null || valor.isBlank()) {
            return null;
        }
        String mensaje = "El parámetro " + parametro + " debe ser una fecha válida en formato yyyy-MM-dd.";
        if (!valor.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}") || valor.startsWith("0000-")) {
            throw new IllegalArgumentException(mensaje);
        }
        try {
            return LocalDate.parse(valor);
        } catch (DateTimeParseException error) {
            throw new IllegalArgumentException(mensaje);
        }
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> datosInvalidos(IllegalArgumentException error) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> idInvalido() {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "El ID del espacio debe ser un número entero."));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> espacioInexistente(NoSuchElementException error) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", error.getMessage()));
    }
}
