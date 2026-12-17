package com.hazplan.spaces.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.hazplan.spaces.model.Reservation;
import com.hazplan.spaces.repository.ReservationRepository.ReservaPersonal;
import com.hazplan.spaces.repository.UserRepository;
import com.hazplan.spaces.service.ReservationService;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private static final Set<String> CAMPOS = Set.of("spaceId", "startDate", "endDate");
    private final ReservationService servicio;
    private final UserRepository usuarios;

    public ReservationController(ReservationService servicio, UserRepository usuarios) {
        this.servicio = servicio;
        this.usuarios = usuarios;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservaPersonal registrar(Authentication sesion, @RequestBody JsonNode datos) {
        if (!datos.isObject() || datos.properties().stream().anyMatch(campo -> !CAMPOS.contains(campo.getKey()))) {
            throw new IllegalArgumentException("Solo se admiten spaceId, startDate y endDate.");
        }
        JsonNode espacio = datos.path("spaceId");
        if (!espacio.isIntegralNumber() || !espacio.canConvertToLong() || espacio.longValue() <= 0) {
            throw new IllegalArgumentException("El ID del espacio debe ser un entero positivo.");
        }
        LocalDate inicio = leerFecha(datos.path("startDate"));
        LocalDate fin = leerFecha(datos.path("endDate"));
        Long usuarioId = usuarios.findByEmail(sesion.getName())
                .orElseThrow(() -> new AuthenticationCredentialsNotFoundException("La sesión ya no es válida."))
                .getId();
        Reservation reserva = servicio.registrarReservacion(usuarioId, espacio.longValue(), inicio, fin);
        return servicio.consultarReservacion(sesion.getName(), reserva.getId());
    }

    @GetMapping
    public List<ReservaPersonal> listar(Authentication sesion) {
        return servicio.listarReservaciones(sesion.getName());
    }

    @GetMapping("/{id}")
    public ReservaPersonal consultar(Authentication sesion, @PathVariable Long id) {
        return servicio.consultarReservacion(sesion.getName(), id);
    }

    private LocalDate leerFecha(JsonNode fecha) {
        if (fecha.isMissingNode() || fecha.isNull()) {
            throw new IllegalArgumentException("La fecha inicial y la fecha final son obligatorias.");
        }
        if (!fecha.isTextual() || !fecha.textValue().matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")) {
            throw new IllegalArgumentException("Utiliza el formato AAAA-MM-DD para las fechas.");
        }
        try {
            return LocalDate.parse(fecha.textValue());
        } catch (DateTimeParseException error) {
            throw new IllegalArgumentException("La fecha indicada no es válida.");
        }
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> datosInvalidos(IllegalArgumentException error) {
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

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<?> fechasOcupadas() {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("mensaje", "El espacio no está disponible durante las fechas seleccionadas."));
    }

    @ExceptionHandler({DataIntegrityViolationException.class, ConcurrencyFailureException.class})
    public ResponseEntity<?> conflicto() {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("mensaje", "No se pudo confirmar la reservación. Consulta de nuevo la disponibilidad."));
    }
}
