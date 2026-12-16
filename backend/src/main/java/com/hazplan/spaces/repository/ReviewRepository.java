package com.hazplan.spaces.repository;

import com.hazplan.spaces.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    interface Resumen {
        Long getSpaceId();
        Double getAverageRating();
        Long getTotalReviews();
    }

    interface ValoracionPublica {
        Long getId();
        Integer getRating();
        String getComment();
        String getAuthorName();
        LocalDateTime getCreatedAt();
    }

    boolean existsByReservationId(Long reservationId);

    String CAMPOS_PUBLICOS = """
            select v.id as id, v.rating as rating, v.comment as comment, v.createdAt as createdAt,
                   concat(u.firstName, ' ', substring(u.lastName, 1, 1), '.') as authorName
            from Review v join v.reservation r join r.user u
            """;

    @Query(CAMPOS_PUBLICOS + " where r.id = :id")
    Optional<ValoracionPublica> findByReservationId(@Param("id") Long id);

    @Query(CAMPOS_PUBLICOS + " where r.space.id = :id order by v.createdAt desc, v.id desc")
    List<ValoracionPublica> listarPorEspacio(@Param("id") Long id);

    String RESUMEN = """
            select e.id as spaceId, avg(v.rating) as averageRating, count(v.id) as totalReviews
            from Space e
            left join Reservation r on r.space = e
            left join Review v on v.reservation = r
            """;

    @Query(RESUMEN + " group by e.id order by e.id")
    List<Resumen> resumenCatalogo();

    @Query(RESUMEN + " where e.id = :id group by e.id")
    Optional<Resumen> resumenEspacio(@Param("id") Long id);
}
