package com.hazplan.spaces.controller;

import com.hazplan.spaces.model.User;
import com.hazplan.spaces.repository.UserRepository;
import com.hazplan.spaces.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserService servicio;
    private final UserRepository usuarios;
    private final AuthenticationManager gestor;
    private final SecurityContextRepository contextos;
    private final SessionAuthenticationStrategy estrategia;

    public AuthController(UserService servicio, UserRepository usuarios, AuthenticationManager gestor,
                          SecurityContextRepository contextos, SessionAuthenticationStrategy estrategia) {
        this.servicio = servicio;
        this.usuarios = usuarios;
        this.gestor = gestor;
        this.contextos = contextos;
        this.estrategia = estrategia;
    }

    @PostMapping("/register")
    public ResponseEntity<?> registrar(@RequestBody Map<String, Object> datos) {
        try {
            User usuario = servicio.registerUser(leerTexto(datos, "firstName"), leerTexto(datos, "lastName"),
                    leerTexto(datos, "email"), leerTexto(datos, "password"));
            return ResponseEntity.status(HttpStatus.CREATED).body(datosPublicos(usuario));
        } catch (IllegalArgumentException error) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", error.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> iniciarSesion(@RequestBody Map<String, Object> datos,
                                          HttpServletRequest solicitud, HttpServletResponse respuesta) {
        String correo = leerTexto(datos, "email");
        String contrasena = leerTexto(datos, "password");
        if (correo == null || correo.isBlank() || contrasena == null || contrasena.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", "El correo y la contraseña son obligatorios."));
        }
        correo = correo.strip().toLowerCase(Locale.ROOT);
        if (correo.codePointCount(0, correo.length()) > 150 || contrasena.getBytes(StandardCharsets.UTF_8).length > 72) {
            return ResponseEntity.badRequest().body(Map.of("mensaje", "El correo o la contraseña superan la longitud permitida."));
        }

        try {
            Authentication autenticacion = gestor.authenticate(
                    UsernamePasswordAuthenticationToken.unauthenticated(correo, contrasena));
            User usuario = usuarios.findByEmail(autenticacion.getName())
                    .orElseThrow(() -> new BadCredentialsException("Credenciales incorrectas."));

            estrategia.onAuthentication(autenticacion, solicitud, respuesta);
            var contexto = SecurityContextHolder.createEmptyContext();
            contexto.setAuthentication(autenticacion);
            SecurityContextHolder.setContext(contexto);
            contextos.saveContext(contexto, solicitud, respuesta);

            return ResponseEntity.ok(datosPublicos(usuario));
        } catch (BadCredentialsException error) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("mensaje", "Credenciales incorrectas."));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> consultarUsuario(Authentication autenticacion) {
        return usuarios.findByEmail(autenticacion.getName())
                .map(usuario -> ResponseEntity.ok(datosPublicos(usuario)))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).build());
    }

    @GetMapping("/csrf")
    public CsrfToken consultarCsrf(CsrfToken token) {
        return token;
    }

    private String leerTexto(Map<String, Object> datos, String campo) {
        return datos.get(campo) instanceof String texto ? texto : null;
    }

    private Map<String, Object> datosPublicos(User usuario) {
        return Map.of(
                "id", usuario.getId(),
                "firstName", usuario.getFirstName(),
                "lastName", usuario.getLastName(),
                "email", usuario.getEmail(),
                "role", usuario.getRole());
    }
}
