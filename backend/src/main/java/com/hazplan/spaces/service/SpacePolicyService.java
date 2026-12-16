package com.hazplan.spaces.service;

import com.hazplan.spaces.model.Space;
import com.hazplan.spaces.model.SpacePolicy;
import com.hazplan.spaces.repository.SpacePolicyRepository;
import com.hazplan.spaces.repository.SpaceRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.regex.Pattern;

@Service
public class SpacePolicyService {
    private static final Pattern ETIQUETA = Pattern.compile("<\\s*[/!?a-zA-Z]");
    private final SpaceRepository espacios;
    private final SpacePolicyRepository politicas;

    public SpacePolicyService(SpaceRepository espacios, SpacePolicyRepository politicas) {
        this.espacios = espacios;
        this.politicas = politicas;
    }

    @Transactional(readOnly = true)
    public List<SpacePolicy> listar(Long espacioId) {
        if (!espacios.existsById(espacioId)) {
            throw new NoSuchElementException("Espacio no encontrado.");
        }
        return politicas.findBySpaceIdOrderByIdAsc(espacioId);
    }

    @Transactional
    public SpacePolicy registrar(Long espacioId, String titulo, String descripcion) {
        Space espacio = bloquearEspacio(espacioId);
        return guardar(new SpacePolicy(espacio, titulo, descripcion), titulo, descripcion);
    }

    @Transactional
    public SpacePolicy actualizar(Long espacioId, Long id, String titulo, String descripcion) {
        bloquearEspacio(espacioId);
        return guardar(buscar(espacioId, id), titulo, descripcion);
    }

    @Transactional
    public void eliminar(Long espacioId, Long id) {
        bloquearEspacio(espacioId);
        politicas.delete(buscar(espacioId, id));
    }

    private Space bloquearEspacio(Long id) {
        return espacios.buscarParaModificar(id)
                .orElseThrow(() -> new NoSuchElementException("Espacio no encontrado."));
    }

    private SpacePolicy buscar(Long espacioId, Long id) {
        return politicas.findByIdAndSpaceId(id, espacioId)
                .orElseThrow(() -> new NoSuchElementException("Política no encontrada en este espacio."));
    }

    private SpacePolicy guardar(SpacePolicy politica, String titulo, String descripcion) {
        titulo = validar(titulo, "El título", 100);
        descripcion = validar(descripcion, "La descripción", 2000);
        Long espacioId = politica.getSpace().getId();
        boolean duplicado = politica.getId() == null
                ? politicas.existsBySpaceIdAndTitle(espacioId, titulo)
                : politicas.existsBySpaceIdAndTitleAndIdNot(espacioId, titulo, politica.getId());
        if (duplicado) {
            throw new DuplicateKeyException("Ya existe una política con ese título en este espacio.");
        }
        politica.setTitle(titulo);
        politica.setDescription(descripcion);
        return politicas.saveAndFlush(politica);
    }

    private String validar(String texto, String campo, int maximo) {
        if (texto == null || texto.isBlank()) {
            throw new IllegalArgumentException(campo + " no puede quedar en blanco.");
        }
        texto = texto.strip();
        if (texto.codePointCount(0, texto.length()) > maximo) {
            throw new IllegalArgumentException(campo + " no puede superar los " + maximo + " caracteres.");
        }
        if (ETIQUETA.matcher(texto).find()) {
            throw new IllegalArgumentException(campo + " debe ser texto sin etiquetas HTML.");
        }
        return texto;
    }
}
