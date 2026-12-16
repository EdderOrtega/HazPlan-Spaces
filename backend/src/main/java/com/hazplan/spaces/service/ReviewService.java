package com.hazplan.spaces.service;

import com.hazplan.spaces.model.Reservation;
import com.hazplan.spaces.model.Review;
import com.hazplan.spaces.repository.ReservationRepository;
import com.hazplan.spaces.repository.ReviewRepository;
import com.hazplan.spaces.repository.ReviewRepository.Resumen;
import com.hazplan.spaces.repository.SpaceRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@Service
@Transactional(readOnly = true)
public class ReviewService {
    private static final ZoneId MONTERREY = ZoneId.of("America/Monterrey");
    private final ReviewRepository valoraciones;
    private final ReservationRepository reservas;
    private final SpaceRepository espacios;

    public ReviewService(ReviewRepository valoraciones, ReservationRepository reservas, SpaceRepository espacios) {
        this.valoraciones = valoraciones;
        this.reservas = reservas;
        this.espacios = espacios;
    }

    public List<Resumen> resumenCatalogo() {
        return valoraciones.resumenCatalogo();
    }

    public Map<String, Object> listar(Long espacioId) {
        Map<String, Object> resultado = resumen(espacioId);
        resultado.put("reviews", valoraciones.listarPorEspacio(espacioId));
        return resultado;
    }

    private Map<String, Object> resumen(Long espacioId) {
        Resumen datos = valoraciones.resumenEspacio(espacioId)
                .orElseThrow(() -> new NoSuchElementException("Espacio no encontrado."));
        Map<String, Object> resultado = new LinkedHashMap<>();
        resultado.put("averageRating", datos.getAverageRating());
        resultado.put("totalReviews", datos.getTotalReviews());
        return resultado;
    }

    public Map<String, Object> elegibilidad(Long espacioId) {
        String correo = correoActual();
        if (!espacios.existsById(espacioId)) {
            throw new NoSuchElementException("Espacio no encontrado.");
        }
        List<ReservationRepository.ReservaElegible> disponibles =
                reservas.listarElegibles(correo, espacioId, LocalDate.now(MONTERREY));
        return Map.of("canReview", !disponibles.isEmpty(), "eligibleReservations", disponibles);
    }

    @Transactional
    public Map<String, Object> publicar(Long espacioId, Long reservaId, Integer puntuacion, String comentario) {
        String correo = correoActual();
        if (reservaId == null || reservaId <= 0) {
            throw new IllegalArgumentException("El ID de reserva debe ser un entero positivo.");
        }
        if (puntuacion == null || puntuacion < 1 || puntuacion > 5) {
            throw new IllegalArgumentException("La puntuación debe ser un entero de 1 a 5.");
        }
        if (comentario != null) {
            comentario = comentario.strip();
            if (comentario.codePointCount(0, comentario.length()) > 2000) {
                throw new IllegalArgumentException("El comentario admite hasta 2000 caracteres.");
            }
            if (comentario.isEmpty()) {
                comentario = null;
            }
        }

        Reservation reserva = reservas.findByIdAndSpaceIdAndUserEmail(reservaId, espacioId, correo)
                .orElseThrow(() -> new NoSuchElementException("Reserva no encontrada para este espacio."));
        LocalDateTime ahora = LocalDateTime.now(MONTERREY);
        if (!reserva.getEndDate().isBefore(ahora.toLocalDate())) {
            throw new AccessDeniedException("Podrás valorar el espacio a partir del día siguiente al fin de la reserva.");
        }
        if (valoraciones.existsByReservationId(reservaId)) {
            throw new DuplicateKeyException("Esta reserva ya tiene una valoración.");
        }

        valoraciones.saveAndFlush(new Review(reserva, puntuacion, comentario, ahora));
        Map<String, Object> resultado = resumen(espacioId);
        resultado.put("review", valoraciones.findByReservationId(reservaId).orElseThrow());
        return resultado;
    }

    private String correoActual() {
        Authentication sesion = SecurityContextHolder.getContext().getAuthentication();
        if (sesion == null || !sesion.isAuthenticated() || sesion instanceof AnonymousAuthenticationToken) {
            throw new AuthenticationCredentialsNotFoundException("Inicia sesión para continuar.");
        }
        return sesion.getName();
    }
}
