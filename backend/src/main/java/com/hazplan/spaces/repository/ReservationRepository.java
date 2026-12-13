package com.hazplan.spaces.repository;

import com.hazplan.spaces.model.Reservation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    @Query("""
            select reserva
            from Reservation reserva
            where reserva.space.id = :espacioId
              and reserva.startDate <= :fin and reserva.endDate >= :inicio
            order by reserva.startDate, reserva.endDate
            """)
    List<Reservation> buscarReservasQueCoinciden(@Param("espacioId") Long espacioId,
                                                @Param("inicio") LocalDate inicio, @Param("fin") LocalDate fin);

    @Query("""
            select distinct reserva.space.id
            from Reservation reserva
            where reserva.startDate <= :fin and reserva.endDate >= :inicio
            """)
    List<Long> buscarIdsDeEspaciosOcupados(@Param("inicio") LocalDate inicio, @Param("fin") LocalDate fin);

    boolean existsBySpaceId(Long espacioId);
}
