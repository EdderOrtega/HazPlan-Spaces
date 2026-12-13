package com.hazplan.spaces.controller;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonSetter;
import com.fasterxml.jackson.databind.JsonNode;
import com.hazplan.spaces.model.Space;
import com.hazplan.spaces.service.SpaceService;
import com.hazplan.spaces.service.SpaceService.EspacioConReservasException;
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

import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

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
    public ResponseEntity<?> crearEspacio(@RequestBody SolicitudEspacio datos) {
        try {
            Space espacio = new Space(datos.nombre, datos.descripcion, datos.ubicacion, datos.precio);
            Space espacioCreado = servicio.createSpace(espacio, datos.idCategoria(), datos.idsCaracteristicas());
            return ResponseEntity.status(HttpStatus.CREATED).body(espacioCreado);
        } catch (IllegalArgumentException error) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
        } catch (DataIntegrityViolationException error) {
            return errorDeIntegridad(error, "No se pudo registrar el espacio. Revisa los datos enviados.");
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizarEspacio(@PathVariable("id") Long id, @RequestBody SolicitudEspacio datos) {
        try {
            Space espacio = new Space(datos.nombre, datos.descripcion, datos.ubicacion, datos.precio);
            return ResponseEntity.ok(servicio.updateSpace(id, espacio, datos.idCategoria(),
                    datos.modificarCategoria, datos.idsCaracteristicas()));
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
        } catch (EspacioConReservasException error) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("mensaje", error.getMessage()));
        } catch (DataIntegrityViolationException error) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("mensaje", "No se pudo eliminar el espacio porque tiene registros asociados."));
        }
    }

    private static class SolicitudEspacio {
        @JsonProperty("name")
        private String nombre;
        @JsonProperty("description")
        private String descripcion;
        @JsonProperty("location")
        private String ubicacion;
        @JsonProperty("price")
        private BigDecimal precio;
        private JsonNode categoria;
        private boolean modificarCategoria;
        private JsonNode caracteristicas;
        private boolean modificarCaracteristicas;

        @JsonSetter("categoryId")
        public void recibirCategoria(JsonNode valor) {
            categoria = valor;
            modificarCategoria = true;
        }

        @JsonSetter("featureIds")
        public void recibirCaracteristicas(JsonNode valor) {
            caracteristicas = valor;
            modificarCaracteristicas = true;
        }

        private Set<Long> idsCaracteristicas() {
            if (!modificarCaracteristicas) {
                return null;
            }
            if (caracteristicas == null || !caracteristicas.isArray()) {
                throw new IllegalArgumentException("featureIds debe ser una lista de identificadores enteros positivos.");
            }
            Set<Long> ids = new HashSet<>();
            for (JsonNode id : caracteristicas) {
                if (!id.isIntegralNumber() || !id.canConvertToLong() || id.longValue() <= 0) {
                    throw new IllegalArgumentException("Cada ID de featureIds debe ser un entero positivo.");
                }
                ids.add(id.longValue());
            }
            return ids;
        }

        private Long idCategoria() {
            if (categoria == null || categoria.isNull()) {
                return null;
            }
            if (!categoria.isIntegralNumber() || !categoria.canConvertToLong() || categoria.longValue() <= 0) {
                throw new IllegalArgumentException("categoryId debe ser un identificador entero positivo.");
            }
            return categoria.longValue();
        }
    }
}
