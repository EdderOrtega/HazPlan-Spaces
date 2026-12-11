package com.hazplan.spaces.controller;

import com.hazplan.spaces.model.User;
import com.hazplan.spaces.service.UserService;
import com.hazplan.spaces.service.UserService.ConflictoDeRol;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService servicio;

    public UserController(UserService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public List<Map<String, Object>> listarUsuarios() {
        return servicio.listarUsuarios().stream().map(this::datosPublicos).toList();
    }

    @PutMapping("/{id}/role")
    public ResponseEntity<?> cambiarRol(@PathVariable("id") Long id, @RequestBody Map<String, Object> datos,
                                         Principal solicitante) {
        if (datos.size() != 1 || !(datos.get("role") instanceof String rol)) {
            return error(HttpStatus.BAD_REQUEST, "Envía únicamente el atributo role con el valor USER o ADMIN.");
        }
        try {
            return ResponseEntity.ok(datosPublicos(servicio.cambiarRol(id, rol, solicitante.getName())));
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (AccessDeniedException e) {
            return error(HttpStatus.FORBIDDEN, e.getMessage());
        } catch (NoSuchElementException e) {
            return error(HttpStatus.NOT_FOUND, e.getMessage());
        } catch (ConflictoDeRol e) {
            return error(HttpStatus.CONFLICT, e.getMessage());
        }
    }

    private Map<String, Object> datosPublicos(User usuario) {
        return Map.of(
                "id", usuario.getId(),
                "firstName", usuario.getFirstName(),
                "lastName", usuario.getLastName(),
                "email", usuario.getEmail(),
                "role", usuario.getRole());
    }

    private ResponseEntity<Map<String, String>> error(HttpStatus estado, String mensaje) {
        return ResponseEntity.status(estado).body(Map.of("mensaje", mensaje));
    }
}
