package com.hazplan.spaces.repository;

import com.hazplan.spaces.model.Reservation;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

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

    interface ReservaElegible {
        Long getId();
        LocalDate getStartDate();
        LocalDate getEndDate();
    }

    @Query("""
            select r.id as id, r.startDate as startDate, r.endDate as endDate
            from Reservation r
            where r.user.email = :correo and r.space.id = :espacioId and r.endDate < :hoy
              and not exists (select v.id from Review v where v.reservation = r)
            order by r.endDate desc, r.id desc
            """)
    List<ReservaElegible> listarElegibles(@Param("correo") String correo, @Param("espacioId") Long espacioId,
                                         @Param("hoy") LocalDate hoy);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Reservation> findByIdAndSpaceIdAndUserEmail(Long id, Long spaceId, String email);
}
