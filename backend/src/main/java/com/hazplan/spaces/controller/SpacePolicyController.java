package com.hazplan.spaces.controller;

import com.hazplan.spaces.model.SpacePolicy;
import com.hazplan.spaces.service.SpacePolicyService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

@RestController
@RequestMapping("/api/spaces/{spaceId}/policies")
public class SpacePolicyController {
    private final SpacePolicyService servicio;

    public SpacePolicyController(SpacePolicyService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<SpacePolicy> listar(@PathVariable Long spaceId) {
        return servicio.listar(spaceId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SpacePolicy registrar(@PathVariable Long spaceId, @RequestBody Map<String, Object> datos) {
        validarCampos(datos);
        return servicio.registrar(spaceId, (String) datos.get("title"), (String) datos.get("description"));
    }

    @PutMapping("/{policyId}")
    public SpacePolicy actualizar(@PathVariable Long spaceId, @PathVariable Long policyId,
                                   @RequestBody Map<String, Object> datos) {
        validarCampos(datos);
        return servicio.actualizar(spaceId, policyId, (String) datos.get("title"), (String) datos.get("description"));
    }

    @DeleteMapping("/{policyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long spaceId, @PathVariable Long policyId) {
        servicio.eliminar(spaceId, policyId);
    }

    private void validarCampos(Map<String, Object> datos) {
        if (!datos.keySet().equals(Set.of("title", "description"))
                || !(datos.get("title") instanceof String) || !(datos.get("description") instanceof String)) {
            throw new IllegalArgumentException("Envía únicamente el título y la descripción como texto.");
        }
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> datosInvalidos(IllegalArgumentException error) {
        return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<?> solicitudInvalida() {
        return ResponseEntity.badRequest().body(Map.of("mensaje", "El contenido de la solicitud no es válido."));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<?> noEncontrado(NoSuchElementException error) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", error.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> conflicto(DataIntegrityViolationException error) {
        String mensaje = error instanceof org.springframework.dao.DuplicateKeyException
                ? "Ya existe una política con ese título en este espacio."
                : "Conflicto al modificar la política. Verifica el título y actualiza el listado.";
        return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", mensaje));
    }
}
