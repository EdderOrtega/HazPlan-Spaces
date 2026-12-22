package com.hazplan.spaces.service;

import com.hazplan.spaces.model.Reservation;
import com.hazplan.spaces.model.Space;
import com.hazplan.spaces.model.User;
import com.hazplan.spaces.repository.ReservationRepository;
import com.hazplan.spaces.repository.ReservationRepository.ReservaPersonal;
import com.hazplan.spaces.repository.SpaceRepository;
import com.hazplan.spaces.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class ReservationService {

    private final ReservationRepository reservas;
    private final UserRepository usuarios;
    private final SpaceRepository espacios;
    private final AvailabilityService disponibilidad;
    private final EmailService correo;

    public ReservationService(ReservationRepository reservas, UserRepository usuarios,
                              SpaceRepository espacios, AvailabilityService disponibilidad, EmailService correo) {
        this.reservas = reservas;
        this.usuarios = usuarios;
        this.espacios = espacios;
        this.disponibilidad = disponibilidad;
        this.correo = correo;
    }

    @Transactional(readOnly = true)
    public List<ReservaPersonal> listarReservaciones(String correo) {
        return reservas.listarPorCuenta(correo);
    }

    @Transactional(readOnly = true)
    public ReservaPersonal consultarReservacion(String correo, Long id) {
        return reservas.buscarPorCuenta(correo, id)
                .orElseThrow(() -> new NoSuchElementException("Reservación no encontrada."));
    }

    @Transactional
    public Reservation registrarReservacion(Long usuarioId, Long espacioId, LocalDate inicio, LocalDate fin) {
        if (usuarioId == null || espacioId == null) {
            throw new IllegalArgumentException("El usuario y el espacio son obligatorios.");
        }

        // Bloquear primero para ver las reservas confirmadas mientras esperábamos el espacio.
        Space espacio = espacios.buscarParaModificar(espacioId)
                .orElseThrow(() -> new NoSuchElementException("Espacio no encontrado."));
        User usuario = usuarios.findById(usuarioId)
                .orElseThrow(() -> new NoSuchElementException("Usuario no encontrado."));

        long dias = disponibilidad.validarPeriodoReservable(inicio, fin);
        if (!reservas.buscarReservasQueCoinciden(espacioId, inicio, fin).isEmpty()) {
            throw new IllegalStateException("El espacio ya está reservado en una o más fechas del periodo solicitado.");
        }

        BigDecimal tarifaDiaria = espacio.getPrice();
        BigDecimal total = tarifaDiaria.multiply(BigDecimal.valueOf(dias));
        LocalDateTime creacion = LocalDateTime.now(AvailabilityService.ZONA_MONTERREY);
        Reservation reserva = reservas.save(new Reservation(usuario, espacio, inicio, fin, creacion, tarifaDiaria, total));
        correo.programarConfirmacion(reserva, dias);
        return reserva;
    }
}
