package com.hazplan.spaces.service;

import com.hazplan.spaces.model.User;
import com.hazplan.spaces.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;
import java.util.regex.Pattern;

@Service
public class UserService {

    private static final String ATOMO_CORREO = "[a-z0-9!#$%&'*+/=?^_`{|}~-]+";
    private static final String ETIQUETA_DOMINIO = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
    private static final Pattern FORMATO_CORREO = Pattern.compile(
            ATOMO_CORREO + "(?:\\." + ATOMO_CORREO + ")*@(?:"
                    + ETIQUETA_DOMINIO + "\\.)+" + ETIQUETA_DOMINIO);
    private static final String CORREO_DUPLICADO = "El correo electrónico ya está registrado.";
    private static final int CODIGO_MYSQL_CLAVE_DUPLICADA = 1062;

    private final UserRepository repositorio;
    private final PasswordEncoder codificador;

    public UserService(UserRepository repositorio, PasswordEncoder codificador) {
        this.repositorio = repositorio;
        this.codificador = codificador;
    }

    public User registerUser(String firstName, String lastName, String email, String password) {
        String nombre = validarNombre(firstName, "El nombre");
        String apellido = validarNombre(lastName, "El apellido");
        String correo = validarCorreo(email);
        validarContrasena(password);

        if (repositorio.existsByEmail(correo)) {
            throw new IllegalArgumentException(CORREO_DUPLICADO);
        }

        User usuario = new User(nombre, apellido, correo, codificador.encode(password));
        try {
            return repositorio.saveAndFlush(usuario);
        } catch (DataIntegrityViolationException error) {
            Throwable causa = error.getMostSpecificCause();
            if (error instanceof DuplicateKeyException
                    || (causa instanceof SQLException errorSql && errorSql.getErrorCode() == CODIGO_MYSQL_CLAVE_DUPLICADA)) {
                throw new IllegalArgumentException(CORREO_DUPLICADO);
            }
            throw error;
        }
    }

    public List<User> listarUsuarios() {
        return repositorio.findAllByOrderByIdAsc();
    }

    @Transactional
    public User cambiarRol(Long id, String rol, String correoSolicitante) {
        if (!"USER".equals(rol) && !"ADMIN".equals(rol)) {
            throw new IllegalArgumentException("El rol debe ser USER o ADMIN.");
        }

        List<User> administradores = repositorio.findByRoleOrderByIdAsc("ADMIN");
        User solicitante = administradores.stream()
                .filter(usuario -> usuario.getEmail().equals(correoSolicitante))
                .findFirst().orElseThrow(() -> new AccessDeniedException("Solo un administrador puede cambiar roles."));
        User usuario = repositorio.findById(id)
                .orElseThrow(() -> new NoSuchElementException("El usuario no existe."));
        if ("ADMIN".equals(usuario.getRole()) && "USER".equals(rol)) {
            if (administradores.size() == 1) {
                throw new ConflictoDeRol("Debe quedar al menos un administrador.");
            }
            if (usuario.getId().equals(solicitante.getId())) {
                throw new ConflictoDeRol("No puedes retirar tus propios permisos de administrador.");
            }
        }

        if (!rol.equals(usuario.getRole())) {
            repositorio.actualizarRol(id, rol);
            usuario.setRole(rol);
        }
        return usuario;
    }

    public static class ConflictoDeRol extends RuntimeException {
        public ConflictoDeRol(String mensaje) {
            super(mensaje);
        }
    }

    private String validarNombre(String valor, String campo) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException(campo + " es obligatorio.");
        }
        String nombre = valor.strip();
        if (nombre.codePointCount(0, nombre.length()) > 80) {
            throw new IllegalArgumentException(campo + " no puede superar los 80 caracteres.");
        }
        return nombre;
    }

    private String validarCorreo(String valor) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalArgumentException("El correo electrónico es obligatorio.");
        }
        String correo = valor.strip().toLowerCase(Locale.ROOT);
        if (correo.codePointCount(0, correo.length()) > 150) {
            throw new IllegalArgumentException("El correo electrónico no puede superar los 150 caracteres.");
        }
        if (!FORMATO_CORREO.matcher(correo).matches() || correo.indexOf('@') > 64) {
            throw new IllegalArgumentException("Escribe un correo electrónico válido.");
        }
        return correo;
    }

    private void validarContrasena(String contrasena) {
        if (contrasena == null || contrasena.isBlank()) {
            throw new IllegalArgumentException("La contraseña es obligatoria.");
        }
        if (contrasena.codePointCount(0, contrasena.length()) < 8) {
            throw new IllegalArgumentException("La contraseña debe tener al menos 8 caracteres.");
        }
        if (contrasena.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("La contraseña no puede superar los 72 bytes en UTF-8.");
        }
    }
}
