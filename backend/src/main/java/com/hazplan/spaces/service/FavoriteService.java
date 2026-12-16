package com.hazplan.spaces.service;

import com.hazplan.spaces.model.Favorite;
import com.hazplan.spaces.model.Space;
import com.hazplan.spaces.model.User;
import com.hazplan.spaces.repository.FavoriteRepository;
import com.hazplan.spaces.repository.SpaceRepository;
import com.hazplan.spaces.repository.UserRepository;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class FavoriteService {

    private final FavoriteRepository favoritos;
    private final UserRepository usuarios;
    private final SpaceRepository espacios;

    public FavoriteService(FavoriteRepository favoritos, UserRepository usuarios, SpaceRepository espacios) {
        this.favoritos = favoritos;
        this.usuarios = usuarios;
        this.espacios = espacios;
    }

    @Transactional(readOnly = true)
    public List<Space> listarFavoritos() {
        return favoritos.findByUserIdOrderByCreatedAtDescIdDesc(usuarioActual().getId())
                .stream().map(Favorite::getSpace).toList();
    }

    @Transactional(readOnly = true)
    public List<Long> listarIdsDeEspacios() {
        return favoritos.listarIdsDeEspacios(usuarioActual().getId());
    }

    @Transactional
    public void agregarFavorito(Long espacioId) {
        validarId(espacioId);
        // Bloquear primero el espacio coordina las altas simultáneas con su eliminación.
        Space espacio = espacios.buscarParaModificar(espacioId)
                .orElseThrow(() -> new NoSuchElementException("El espacio no existe."));
        User usuario = usuarioActual();
        if (!favoritos.existsByUserIdAndSpaceId(usuario.getId(), espacioId)) {
            favoritos.save(new Favorite(usuario, espacio, LocalDateTime.now()));
        }
    }

    @Transactional
    public void retirarFavorito(Long espacioId) {
        validarId(espacioId);
        favoritos.eliminarFavorito(usuarioActual().getId(), espacioId);
    }

    private User usuarioActual() {
        Authentication sesion = SecurityContextHolder.getContext().getAuthentication();
        if (sesion == null || !sesion.isAuthenticated() || sesion instanceof AnonymousAuthenticationToken) {
            throw new AuthenticationCredentialsNotFoundException("Inicia sesión para continuar.");
        }
        return usuarios.findByEmail(sesion.getName())
                .orElseThrow(() -> new AuthenticationCredentialsNotFoundException("La sesión ya no es válida."));
    }

    private void validarId(Long espacioId) {
        if (espacioId == null || espacioId <= 0) {
            throw new IllegalArgumentException("El ID del espacio debe ser un entero positivo.");
        }
    }
}
