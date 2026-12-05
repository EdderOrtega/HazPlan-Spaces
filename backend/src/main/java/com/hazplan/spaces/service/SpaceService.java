package com.hazplan.spaces.service;

import com.hazplan.spaces.model.Space;
import com.hazplan.spaces.repository.SpaceRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class SpaceService {

    private final SpaceRepository repositorio;

    public SpaceService(SpaceRepository repositorio) {
        this.repositorio = repositorio;
    }

    public List<Space> getAllSpaces() {
        return repositorio.findAll();
    }

    public Space getSpaceById(Long id) {
        return repositorio.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Espacio no encontrado"));
    }

    public Space createSpace(Space space) {
        if (space == null) {
            throw new IllegalArgumentException("El espacio es obligatorio");
        }

        String nombre = space.getName();
        if (nombre == null || nombre.isBlank()) {
            throw new IllegalArgumentException("El nombre es obligatorio");
        }
        nombre = nombre.strip();
        if (nombre.codePointCount(0, nombre.length()) > 150) {
            throw new IllegalArgumentException("El nombre no puede superar los 150 caracteres");
        }

        String descripcion = space.getDescription();
        if (descripcion == null || descripcion.isBlank()) {
            throw new IllegalArgumentException("La descripción es obligatoria");
        }

        String ubicacion = space.getLocation();
        if (ubicacion == null || ubicacion.isBlank()) {
            throw new IllegalArgumentException("La ubicación es obligatoria");
        }
        if (ubicacion.codePointCount(0, ubicacion.length()) > 200) {
            throw new IllegalArgumentException("La ubicación no puede superar los 200 caracteres");
        }

        BigDecimal precio = space.getPrice();
        if (precio == null || precio.signum() <= 0) {
            throw new IllegalArgumentException("El precio debe ser mayor que cero");
        }
        long digitosEnteros = precio.precision() - (long) precio.scale();
        if (digitosEnteros > 8 || precio.scale() > 2) {
            throw new IllegalArgumentException("El precio admite hasta 8 dígitos enteros y 2 decimales");
        }

        if (repositorio.existsByName(nombre)) {
            throw new IllegalArgumentException("Ya existe un espacio con ese nombre");
        }

        space.setName(nombre);
        space.setId(null);
        return repositorio.save(space);
    }

    public void deleteSpace(Long id) {
        if (!repositorio.existsById(id)) {
            throw new NoSuchElementException("Espacio no encontrado");
        }
        repositorio.deleteById(id);
    }
}
