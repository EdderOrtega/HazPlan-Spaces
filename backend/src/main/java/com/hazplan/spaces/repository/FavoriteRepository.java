package com.hazplan.spaces.repository;

import com.hazplan.spaces.model.Favorite;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FavoriteRepository extends JpaRepository<Favorite, Long> {

    @EntityGraph(attributePaths = {"space", "space.category", "space.features"})
    List<Favorite> findByUserIdOrderByCreatedAtDescIdDesc(Long userId);

    @Query("select f.space.id from Favorite f where f.user.id = :usuarioId order by f.createdAt desc, f.id desc")
    List<Long> listarIdsDeEspacios(@Param("usuarioId") Long usuarioId);

    boolean existsByUserIdAndSpaceId(Long userId, Long spaceId);

    Optional<Favorite> findByUserIdAndSpaceId(Long userId, Long spaceId);

    @Modifying
    @Query("delete from Favorite f where f.user.id = :usuarioId and f.space.id = :espacioId")
    void eliminarFavorito(@Param("usuarioId") Long usuarioId, @Param("espacioId") Long espacioId);

    @Modifying
    @Query("delete from Favorite f where f.space.id = :espacioId")
    void eliminarPorEspacio(@Param("espacioId") Long espacioId);
}
