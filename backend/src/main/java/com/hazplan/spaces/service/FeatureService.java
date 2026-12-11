package com.hazplan.spaces.service;

import com.hazplan.spaces.model.Feature;
import com.hazplan.spaces.repository.FeatureRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.SQLException;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Set;

@Service
public class FeatureService {

    private static final Set<String> ICONOS_PERMITIDOS = Set.of(
            "parking", "pool", "wifi", "air-conditioning", "bathroom", "lighting", "grill",
            "shower", "covered", "changing-room", "accessibility", "security", "cafeteria",
            "sound", "garden", "kitchen", "furniture", "sports-equipment", "electricity",
            "drinking-water", "other");
    private static final String NOMBRE_DUPLICADO = "Ya existe una característica con ese nombre.";
    private static final int CODIGO_MYSQL_CLAVE_DUPLICADA = 1062;

    private final FeatureRepository repositorio;

    public FeatureService(FeatureRepository repositorio) {
        this.repositorio = repositorio;
    }

    public List<Feature> listarCaracteristicas() {
        return repositorio.findAll();
    }

    public Feature obtenerCaracteristica(Long id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("El ID de la característica debe ser un entero positivo.");
        }
        return repositorio.findById(id)
                .orElseThrow(() -> new NoSuchElementException("La característica no existe."));
    }

    public Feature registrarCaracteristica(String nombre, String icono) {
        String nombreValidado = validarNombre(nombre);
        String iconoValidado = validarIcono(icono);
        if (repositorio.existsByName(nombreValidado)) {
            throw new IllegalArgumentException(NOMBRE_DUPLICADO);
        }
        return guardar(new Feature(nombreValidado, iconoValidado));
    }

    @Transactional
    public Feature actualizarCaracteristica(Long id, String nombre, String icono) {
        Feature caracteristica = obtenerCaracteristica(id);
        String nombreValidado = validarNombre(nombre);
        String iconoValidado = validarIcono(icono);
        if (repositorio.existsByNameAndIdNot(nombreValidado, id)) {
            throw new IllegalArgumentException(NOMBRE_DUPLICADO);
        }
        caracteristica.setName(nombreValidado);
        caracteristica.setIcon(iconoValidado);
        return guardar(caracteristica);
    }

    @Transactional
    public void eliminarCaracteristica(Long id) {
        Feature caracteristica = obtenerCaracteristica(id);
        repositorio.eliminarAsociaciones(id);
        repositorio.delete(caracteristica);
    }

    private String validarNombre(String nombre) {
        if (nombre == null || nombre.isBlank()) {
            throw new IllegalArgumentException("El nombre de la característica es obligatorio.");
        }
        String limpio = nombre.strip();
        if (limpio.codePointCount(0, limpio.length()) > 100) {
            throw new IllegalArgumentException("El nombre no puede superar los 100 caracteres.");
        }
        return limpio;
    }

    private String validarIcono(String icono) {
        if (icono == null || icono.isBlank()) {
            throw new IllegalArgumentException("El identificador del ícono es obligatorio.");
        }
        String limpio = icono.strip();
        if (limpio.codePointCount(0, limpio.length()) > 50) {
            throw new IllegalArgumentException("El identificador del ícono no puede superar los 50 caracteres.");
        }
        if (!ICONOS_PERMITIDOS.contains(limpio)) {
            throw new IllegalArgumentException("El identificador del ícono no está permitido.");
        }
        return limpio;
    }

    private Feature guardar(Feature caracteristica) {
        try {
            return repositorio.saveAndFlush(caracteristica);
        } catch (DataIntegrityViolationException error) {
            Throwable causa = error.getMostSpecificCause();
            if (error instanceof DuplicateKeyException
                    || (causa instanceof SQLException sql && sql.getErrorCode() == CODIGO_MYSQL_CLAVE_DUPLICADA)) {
                throw new IllegalArgumentException(NOMBRE_DUPLICADO);
            }
            throw error;
        }
    }
}
