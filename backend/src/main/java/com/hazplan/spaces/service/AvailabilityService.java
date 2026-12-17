package com.hazplan.spaces.service;

import com.hazplan.spaces.repository.ReservationRepository;
import com.hazplan.spaces.repository.SpaceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

@Service
public class AvailabilityService {

    private static final int MAXIMO_DIAS = 366;
    static final ZoneId ZONA_MONTERREY = ZoneId.of("America/Monterrey");

    private final ReservationRepository reservas;
    private final SpaceRepository espacios;

    public AvailabilityService(ReservationRepository reservas, SpaceRepository espacios) {
        this.reservas = reservas;
        this.espacios = espacios;
    }

    @Transactional(readOnly = true)
    public List<Map<String, LocalDate>> consultarRangosOcupados(Long id, LocalDate inicio, LocalDate fin) {
        validarRango(inicio, fin);
        if (!espacios.existsById(id)) {
            throw new NoSuchElementException("Espacio no encontrado.");
        }

        return reservas.buscarReservasQueCoinciden(id, inicio, fin).stream()
                .map(reserva -> Map.of(
                        "startDate", reserva.getStartDate().isBefore(inicio) ? inicio : reserva.getStartDate(),
                        "endDate", reserva.getEndDate().isAfter(fin) ? fin : reserva.getEndDate()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Long> consultarIdsDisponibles(LocalDate inicio, LocalDate fin) {
        validarPeriodoReservable(inicio, fin);

        Set<Long> ocupados = new HashSet<>(reservas.buscarIdsDeEspaciosOcupados(inicio, fin));
        return espacios.listarIds().stream().filter(id -> !ocupados.contains(id)).toList();
    }

    public LocalDate hoyEnMonterrey() {
        return LocalDate.now(ZONA_MONTERREY);
    }

    long validarPeriodoReservable(LocalDate inicio, LocalDate fin) {
        long dias = validarRango(inicio, fin);
        if (inicio.isBefore(hoyEnMonterrey())) {
            throw new IllegalArgumentException("La fecha inicial no puede ser anterior al día de hoy en Monterrey.");
        }
        return dias;
    }

    private long validarRango(LocalDate inicio, LocalDate fin) {
        if (inicio == null || fin == null) {
            throw new IllegalArgumentException("La fecha inicial y la fecha final son obligatorias.");
        }
        if (inicio.isAfter(fin)) {
            throw new IllegalArgumentException("La fecha inicial debe ser anterior o igual a la fecha final.");
        }
        long dias = ChronoUnit.DAYS.between(inicio, fin) + 1;
        if (dias > MAXIMO_DIAS) {
            throw new IllegalArgumentException("El periodo no puede superar 366 días naturales, incluidos ambos extremos.");
        }
        return dias;
    }
}
