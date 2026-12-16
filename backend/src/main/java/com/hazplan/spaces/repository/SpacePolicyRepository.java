package com.hazplan.spaces.repository;

import com.hazplan.spaces.model.SpacePolicy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SpacePolicyRepository extends JpaRepository<SpacePolicy, Long> {
    List<SpacePolicy> findBySpaceIdOrderByIdAsc(Long spaceId);

    Optional<SpacePolicy> findByIdAndSpaceId(Long id, Long spaceId);

    boolean existsBySpaceIdAndTitle(Long spaceId, String title);

    boolean existsBySpaceIdAndTitleAndIdNot(Long spaceId, String title, Long id);

    @Modifying
    @Query("delete from SpacePolicy p where p.space.id = :spaceId")
    void eliminarPorEspacio(@Param("spaceId") Long spaceId);
}
