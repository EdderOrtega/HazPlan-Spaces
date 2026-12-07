package com.hazplan.spaces.controller;

import com.hazplan.spaces.model.Space;
import com.hazplan.spaces.service.SpaceService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/spaces")
@CrossOrigin(origins = "http://localhost:5173")
public class SpaceController {

    private static final int CODIGO_MYSQL_CLAVE_DUPLICADA = 1062;

    private final SpaceService servicio;

    public SpaceController(SpaceService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public ResponseEntity<List<Space>> listarEspacios() {
        return ResponseEntity.ok(servicio.getAllSpaces());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> obtenerEspacio(@PathVariable("id") Long id) {
        try {
            return ResponseEntity.ok(servicio.getSpaceById(id));
        } catch (NoSuchElementException error) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", error.getMessage()));
        }
    }

    @PostMapping
    public ResponseEntity<?> crearEspacio(@RequestBody Space espacio) {
        try {
            Space espacioCreado = servicio.createSpace(espacio);
            return ResponseEntity.status(HttpStatus.CREATED).body(espacioCreado);
        } catch (IllegalArgumentException error) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
        } catch (DataIntegrityViolationException error) {
            return errorDeIntegridad(error, "No se pudo registrar el espacio. Revisa los datos enviados.");
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizarEspacio(@PathVariable("id") Long id, @RequestBody Space espacio) {
        try {
            return ResponseEntity.ok(servicio.updateSpace(id, espacio));
        } catch (NoSuchElementException error) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", error.getMessage()));
        } catch (IllegalArgumentException error) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
        } catch (DataIntegrityViolationException error) {
            return errorDeIntegridad(error, "No se pudo actualizar el espacio. Revisa los datos enviados.");
        }
    }

    private ResponseEntity<Map<String, String>> errorDeIntegridad(DataIntegrityViolationException error, String mensaje) {
        Throwable causa = error.getMostSpecificCause();
        if (error instanceof DuplicateKeyException
                || (causa instanceof SQLException errorSql && errorSql.getErrorCode() == CODIGO_MYSQL_CLAVE_DUPLICADA)) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", "Ya existe un espacio con ese nombre"));
        }
        return ResponseEntity.badRequest().body(Map.of("mensaje", mensaje));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminarEspacio(@PathVariable("id") Long id) {
        try {
            servicio.deleteSpace(id);
            return ResponseEntity.noContent().build();
        } catch (NoSuchElementException error) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("mensaje", error.getMessage()));
        }
    }
}
